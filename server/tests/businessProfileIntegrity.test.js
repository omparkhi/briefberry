import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { makePdf } from "./fixtures/ocrPdf.js";

const store = {
  users: new Map(),
  organizations: new Map(),
  memberships: [],
  profiles: new Map(), // orgId -> profile
  sources: new Map(), // `${profileId}::${sourceUrl}` -> source
  versions: [],
  auditLogs: [],
  jobs: new Map(),
  seq: 1,
};

function nextId(prefix) {
  store.seq += 1;
  return `${prefix}-${store.seq}`;
}

function getProfileSources(profileId) {
  return Array.from(store.sources.values())
    .filter((s) => s.profileId === profileId)
    .sort((a, b) => new Date(b.fetchedAt) - new Date(a.fetchedAt));
}

function getProfileVersions(profileId) {
  return store.versions
    .filter((v) => v.profileId === profileId)
    .sort((a, b) => b.version - a.version);
}

const mockPrisma = {
  user: {
    findUnique: vi.fn(async ({ where }) => store.users.get(where.id) || null),
  },
  organization: {
    findUnique: vi.fn(async ({ where }) => store.organizations.get(where.id) || null),
  },
  membership: {
    findUnique: vi.fn(async ({ where }) => {
      const key = where.organizationId_userId;
      if (!key) return null;
      const m = store.memberships.find(
        (x) => x.organizationId === key.organizationId && x.userId === key.userId
      );
      if (!m) return null;
      return {
        ...m,
        organization: store.organizations.get(m.organizationId) || null,
      };
    }),
  },
  auditLog: {
    create: vi.fn(async ({ data }) => {
      const row = { id: nextId("audit"), ...data, createdAt: new Date() };
      store.auditLogs.push(row);
      return row;
    }),
  },
  businessProfile: {
    findUnique: vi.fn(async ({ where, include }) => {
      let profile = null;
      if (where.organizationId) {
        profile = store.profiles.get(where.organizationId) || null;
      } else if (where.id) {
        profile = Array.from(store.profiles.values()).find((p) => p.id === where.id) || null;
      }
      if (!profile) return null;
      const out = { ...profile };
      if (include?.sources) out.sources = getProfileSources(profile.id);
      if (include?.versions) out.versions = getProfileVersions(profile.id);
      if (include?.approvedBy) {
        const u = profile.approvedByUserId ? store.users.get(profile.approvedByUserId) : null;
        out.approvedBy = u ? { id: u.id, email: u.email, name: u.name } : null;
      }
      return out;
    }),
    create: vi.fn(async ({ data }) => {
      const row = {
        id: nextId("bp"),
        companyName: null,
        websiteUrl: null,
        description: null,
        productsServices: [],
        valueProposition: null,
        targetCustomers: null,
        targetGeography: null,
        preferredLanguage: "en",
        messagingTone: null,
        companyContext: null,
        claims: [],
        status: "DRAFT",
        version: 1,
        approvedAt: null,
        approvedByUserId: null,
        approvedSnapshot: null,
        analysisMeta: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };
      store.profiles.set(row.organizationId, row);
      return { ...row };
    }),
    update: vi.fn(async ({ where, data }) => {
      const existing = Array.from(store.profiles.values()).find((p) => p.id === where.id);
      if (!existing) throw new Error("Profile not found");
      const updated = { ...existing, ...data, updatedAt: new Date() };
      store.profiles.set(updated.organizationId, updated);
      return { ...updated };
    }),
  },
  businessProfileSource: {
    upsert: vi.fn(async ({ where, update, create }) => {
      const k = `${where.profileId_sourceUrl.profileId}::${where.profileId_sourceUrl.sourceUrl}`;
      const existing = store.sources.get(k);
      const row = existing
        ? { ...existing, ...update }
        : { id: nextId("src"), ...create, createdAt: new Date() };
      store.sources.set(k, row);
      return { ...row };
    }),
    deleteMany: vi.fn(async () => {
      throw new Error("deleteMany must NOT be called during re-analysis!");
    }),
  },
  businessProfileVersion: {
    create: vi.fn(async ({ data }) => {
      const row = { id: nextId("ver"), ...data, createdAt: new Date() };
      store.versions.push(row);
      return { ...row };
    }),
  },
  websiteAnalysisJob: {
    create: vi.fn(async ({ data }) => ({ ...data, id: "analysis" })),
    findFirst: vi.fn(async () => null),
    update: vi.fn(async ({ where, data }) => ({ id: where.id, ...data })),
  },
  $transaction: vi.fn(async (fn) => fn(mockPrisma)),
};

vi.mock("../src/config/prisma.js", () => ({
  default: mockPrisma,
  prisma: mockPrisma,
}));

const staged = new Map();
const stageSet = vi.fn((key, value) => staged.set(key, value));
vi.mock("../src/config/redis.js", () => ({
  checkRedisHealth: async () => ({ connected: true }),
  getRedisClient: () => ({
    set: stageSet,
    eval: async (_script, _n, key, token) => { if (staged.get(key) === token) staged.delete(key); },
    mget: (...keys) => keys.map((key) => staged.get(key)),
  }),
  createRedisConnection: vi.fn(),
  closeRedisConnections: vi.fn(),
}));
const enqueue = vi.fn(async () => ({ bullmqJobId: "test" }));
vi.mock("../src/queues/websiteAnalysis.queue.js", async (original) => ({
  ...await original(), enqueueWebsiteAnalysisJob: enqueue,
}));
const { default: app } = await import("../src/app.js");
const { signAccessToken } = await import("../src/modules/auth/token.util.js");
const { upsertDraftFromAnalysis } = await import(
  "../src/modules/business-profile/businessProfile.repository.js"
);

describe("M02 Business Context Integrity (Repository + API Integration)", () => {
  const owner = { id: "11111111-1111-4111-8111-111111111111", email: "owner@acme.local", name: "Owner", status: "ACTIVE" };
  const manager = { id: "22222222-2222-4222-8222-222222222222", email: "manager@acme.local", name: "Manager", status: "ACTIVE" };
  const member = { id: "33333333-3333-4333-8333-333333333333", email: "member@acme.local", name: "Member", status: "ACTIVE" };
  const orgA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Org A", slug: "org-a", status: "ACTIVE" };
  const orgB = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Org B", slug: "org-b", status: "ACTIVE" };

  let ownerToken;
  let managerToken;
  let memberToken;

  beforeEach(() => {
    store.users.clear();
    store.organizations.clear();
    store.memberships = [];
    store.profiles.clear();
    store.sources.clear();
    store.versions = [];
    store.auditLogs = [];
    store.jobs.clear();

    store.users.set(owner.id, owner);
    store.users.set(manager.id, manager);
    store.users.set(member.id, member);
    store.organizations.set(orgA.id, orgA);
    store.organizations.set(orgB.id, orgB);

    store.memberships.push(
      { organizationId: orgA.id, userId: owner.id, role: "OWNER", status: "ACTIVE" },
      { organizationId: orgA.id, userId: manager.id, role: "MANAGER", status: "ACTIVE" },
      { organizationId: orgA.id, userId: member.id, role: "MEMBER", status: "ACTIVE" },
      { organizationId: orgB.id, userId: member.id, role: "OWNER", status: "ACTIVE" }
    );

    ownerToken = signAccessToken(owner);
    managerToken = signAccessToken(manager);
    memberToken = signAccessToken(member);
  });

  it("limits uploads to authorized editors and passes scoped references into analysis", async () => {
    const upload = (token) => request(app).post("/api/v1/business-profile/documents")
      .set("Authorization", "Bearer " + token).set("X-Organization-Id", orgA.id)
      .set("X-File-Name", "company.txt").type("application/octet-stream").send(Buffer.from("Product details"));
    await upload(memberToken).expect(403);
    const { body } = await upload(ownerToken).expect(201);
    const id = body.document.id;
    expect(body.document.text).toBeUndefined();
    const analyze = (token, org, documentIds) => request(app).post("/api/v1/business-profile/analyze")
      .set("Authorization", "Bearer " + token).set("X-Organization-Id", org)
      .send({ websiteUrl: "https://example.com", documentIds });
    await analyze(managerToken, orgA.id, [id]).expect(409);
    await analyze(memberToken, orgB.id, [id]).expect(409);
    await analyze(ownerToken, orgA.id, [id, id]).expect(400);
    await analyze(ownerToken, orgA.id, [id]).expect(202);
    expect(enqueue).toHaveBeenCalledTimes(1);
    const job = enqueue.mock.calls[0][0];
    expect(job.documentIds).toEqual([id]);
    const { executeWebsiteAnalysisJob } = await import("../src/modules/business-profile/businessProfile.service.js");
    const generateProfileFn = vi.fn(async () => ({ profile: { companyName: "Test" }, meta: {} }));
    await executeWebsiteAnalysisJob({
      ...job, generateProfileFn,
      crawlFn: async () => ({
        pages: [{ sourceUrl: "https://example.com/", text: "Homepage" }],
        discoveredPages: [], fetchedPages: [], skippedPages: [], failedPages: [],
      }),
    });
    expect(generateProfileFn.mock.calls[0][0].pages.map((page) => page.text)).toEqual(["Homepage", "Product details"]);
  }, 20000);

  it("requires acceptance of incomplete scans and preserves OCR sources beside website evidence", async () => {
    const response = await request(app).post("/api/v1/business-profile/documents")
      .set("Authorization", "Bearer " + ownerToken).set("X-Organization-Id", orgA.id)
      .set("X-File-Name", "brochure.pdf").set("Accept", "application/x-ndjson")
      .type("application/octet-stream").send(makePdf(["scan", "large"])).expect(200);
    const events = response.text.trim().split("\n").map((line) => JSON.parse(line));
    expect(events[0].readingPage).toBe(1);
    const { id, partial, issues } = events.at(-1).document;
    expect(partial).toBe(true);
    expect(issues[0].page).toBe(2);
    expect(stageSet).toHaveBeenCalledWith(expect.stringContaining(orgA.id + ":" + owner.id), expect.any(String), "EX", 86400);
    const analyze = (acceptedPartialIds, token = ownerToken, org = orgA.id) => request(app)
      .post("/api/v1/business-profile/analyze").set("Authorization", "Bearer " + token)
      .set("X-Organization-Id", org).send({ websiteUrl: "https://example.com", documentIds: [id], acceptedPartialIds });
    await analyze([]).expect(409);
    await analyze([id], managerToken).expect(409);
    await analyze([id], memberToken, orgB.id).expect(409);
    await analyze([id]).expect(202);
    const { executeWebsiteAnalysisJob } = await import("../src/modules/business-profile/businessProfile.service.js");
    const generateProfileFn = vi.fn(async () => ({ profile: { companyName: "Fixture" }, meta: {} }));
    await executeWebsiteAnalysisJob({
      ...enqueue.mock.calls[0][0], generateProfileFn,
      crawlFn: async () => ({
        pages: [{ sourceUrl: "https://example.com/", text: "Homepage" }],
        discoveredPages: [], fetchedPages: [], skippedPages: [], failedPages: [],
      }),
    });
    const [web, document] = generateProfileFn.mock.calls[0][0].pages;
    expect(web.text).toBe("Homepage");
    expect(document.text).toContain("Company Profile");
    expect(document.pageNumbers).toEqual([1]);
    expect(document.sourceUrl).toBe("urn:briefberry:document:" + id);
    expect(staged.has("briefberry:ocr:slot:0")).toBe(false);
  }, 65000);

  async function seedOrgAProfile() {
    await upsertDraftFromAnalysis({
      organizationId: orgA.id,
      websiteUrl: "https://acme-m02.example/",
      generatedProfile: {
        companyName: "Acme Workforce",
        description: "Face recognition attendance platform.",
        productsServices: ["Smart Attendance"],
        valueProposition: "Zero-hardware check-ins in 500ms.",
        targetCustomers: "Colleges and multi-branch teams",
        targetGeography: "India",
        preferredLanguage: "en",
        messagingTone: "Clear and practical",
        claims: [
          {
            field: "Core Tech",
            value: "Browser-based face recognition",
            sourceType: "SOURCE",
            confidence: "HIGH",
            sourceUrl: "https://acme-m02.example/",
            evidence: "Runs on any camera browser.",
            userConfirmed: true, // AI must NEVER auto-confirm!
          },
          {
            field: "Pricing",
            value: "SaaS subscription",
            sourceType: "USER_CONFIRMED", // Must be downgraded to INFERRED
            confidence: "MEDIUM",
            sourceUrl: "https://acme-m02.example/pricing",
            evidence: "Monthly plans",
          },
        ],
      },
      pages: [
        {
          sourceUrl: "https://acme-m02.example/",
          title: "Acme Home",
          excerpt: "Runs on any camera browser.",
          contentHash: "hash-home-v1",
          httpStatus: 200,
        },
        {
          sourceUrl: "https://acme-m02.example/pricing",
          title: "Acme Pricing",
          excerpt: "Monthly plans",
          contentHash: "hash-pricing-v1",
          httpStatus: 200,
        },
      ],
      analysisMeta: {
        provider: "sarvam",
        model: "sarvam-105b",
        promptVersion: "business-profile-v2",
        crawl: { discoveredCount: 5, fetchedCount: 2, renderedCount: 1, skippedCount: 3, failedCount: 0 },
        intelligence: {
          productFeatures: ["Live face detection"],
          buyerPersonas: ["HR Manager"],
          problemsSolved: ["Proxy attendance"],
          differentiators: ["No biometric hardware"],
          industriesServed: ["Education"],
          businessModel: "B2B SaaS",
        },
      },
    });
  }

  it("never auto-marks AI claims as USER_CONFIRMED and captures full snapshot + sources", async () => {
    await seedOrgAProfile();

    const profile = store.profiles.get(orgA.id);
    expect(profile.claims[0].userConfirmed).toBe(false);
    expect(profile.claims[0].confidence).toBe("HIGH");
    expect(profile.claims[1].sourceType).toBe("INFERRED");
    expect(profile.claims[1].userConfirmed).toBe(false);
    expect(store.versions[0].snapshot.productFeatures).toEqual(["Live face detection"]);
    expect(store.versions[0].snapshot.sources).toHaveLength(2);
    expect(mockPrisma.businessProfileSource.deleteMany).not.toHaveBeenCalled();
  });

  it("edits all 6 intelligence fields, preserves confidence, and supports USER_CONFIRMED with original AI evidence", async () => {
    await seedOrgAProfile();

    const res = await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        productFeatures: ["Live face detection", "Anti-spoofing"],
        buyerPersonas: ["HR Manager", "Campus Dean"],
        problemsSolved: ["Proxy attendance", "Manual spreadsheets"],
        differentiators: ["No biometric hardware", "500ms check-in"],
        industriesServed: ["Education", "Enterprise"],
        businessModel: "B2B SaaS per seat",
        claims: [
          {
            field: "Core Tech",
            value: "Browser-based AI face recognition",
            sourceType: "USER_CONFIRMED",
            confidence: "HIGH",
            sourceUrl: "https://acme-m02.example/",
            evidence: "Runs on any camera browser.",
            userConfirmed: true,
          },
        ],
      });

    expect(res.status).toBe(200);
    const intel = res.body.profile.analysisMeta.intelligence;
    expect(intel.productFeatures).toEqual(["Live face detection", "Anti-spoofing"]);
    expect(intel.buyerPersonas).toEqual(["HR Manager", "Campus Dean"]);
    expect(intel.problemsSolved).toEqual(["Proxy attendance", "Manual spreadsheets"]);
    expect(intel.differentiators).toEqual(["No biometric hardware", "500ms check-in"]);
    expect(intel.industriesServed).toEqual(["Education", "Enterprise"]);
    expect(intel.businessModel).toBe("B2B SaaS per seat");

    const savedClaim = res.body.profile.claims[0];
    expect(savedClaim.sourceType).toBe("USER_CONFIRMED");
    expect(savedClaim.userConfirmed).toBe(true);
    expect(savedClaim.confidence).toBe("HIGH");
    expect(savedClaim.evidence).toBe("Runs on any camera browser.");
    expect(savedClaim.originalAiValue).toBe("Browser-based face recognition");
    expect(savedClaim.originalAiSourceType).toBe("SOURCE");
    expect(savedClaim.confirmedByUserId).toBe(manager.id);
    expect(savedClaim.confirmedAt).toBeTruthy();
  });

  it("POST /approve -> GET /approved-context returns all 14 fields, claims, sources, and crawl metadata", async () => {
    await seedOrgAProfile();

    await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        productFeatures: ["Live face detection", "Anti-spoofing"],
        buyerPersonas: ["HR Manager", "Campus Dean"],
        problemsSolved: ["Proxy attendance", "Manual spreadsheets"],
        differentiators: ["No biometric hardware", "500ms check-in"],
        industriesServed: ["Education", "Enterprise"],
        businessModel: "B2B SaaS per seat",
        claims: [
          {
            field: "Core Tech",
            value: "Browser-based AI face recognition",
            sourceType: "USER_CONFIRMED",
            confidence: "HIGH",
            sourceUrl: "https://acme-m02.example/",
            evidence: "Runs on any camera browser.",
            userConfirmed: true,
          },
        ],
      });

    const approveRes = await request(app)
      .post("/api/v1/business-profile/approve")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id);

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.profile.status).toBe("APPROVED");

    const ctxRes = await request(app)
      .get("/api/v1/business-profile/approved-context")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);

    expect(ctxRes.status).toBe(200);
    const ctx = ctxRes.body.context;
    expect(ctx.companyName).toBe("Acme Workforce");
    expect(ctx.websiteUrl).toBe("https://acme-m02.example/");
    expect(ctx.description).toBe("Face recognition attendance platform.");
    expect(ctx.productsServices).toEqual(["Smart Attendance"]);
    expect(ctx.productFeatures).toEqual(["Live face detection", "Anti-spoofing"]);
    expect(ctx.valueProposition).toBe("Zero-hardware check-ins in 500ms.");
    expect(ctx.problemsSolved).toEqual(["Proxy attendance", "Manual spreadsheets"]);
    expect(ctx.industriesServed).toEqual(["Education", "Enterprise"]);
    expect(ctx.targetCustomers).toBe("Colleges and multi-branch teams");
    expect(ctx.buyerPersonas).toEqual(["HR Manager", "Campus Dean"]);
    expect(ctx.targetGeography).toBe("India");
    expect(ctx.businessModel).toBe("B2B SaaS per seat");
    expect(ctx.differentiators).toEqual(["No biometric hardware", "500ms check-in"]);
    expect(ctx.preferredLanguage).toBe("en");
    expect(ctx.claims[0].userConfirmed).toBe(true);
    expect(ctx.claims[0].confidence).toBe("HIGH");
    expect(ctx.sources).toHaveLength(2);
    expect(ctx.analysisMeta.crawl.fetchedCount).toBe(2);
  });

  it("re-analysis preserves historical BusinessProfileSource rows (no deleteMany) and keeps approvedSnapshot intact", async () => {
    await seedOrgAProfile();

    await request(app)
      .post("/api/v1/business-profile/approve")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id);

    await upsertDraftFromAnalysis({
      organizationId: orgA.id,
      websiteUrl: "https://acme-m02.example/",
      generatedProfile: {
        companyName: "Acme Workforce v2",
        description: "Updated description",
        productsServices: ["Smart Attendance"],
        claims: [],
      },
      pages: [
        {
          sourceUrl: "https://acme-m02.example/about",
          title: "Acme About",
          excerpt: "Founded in 2024.",
          contentHash: "hash-about-v2",
          httpStatus: 200,
        },
      ],
      analysisMeta: {
        provider: "sarvam",
        model: "sarvam-105b",
        promptVersion: "business-profile-v2",
        intelligence: { productFeatures: ["New feature"] },
      },
    });

    const profile = store.profiles.get(orgA.id);
    const urls = getProfileSources(profile.id).map((s) => s.sourceUrl).sort();
    expect(urls).toEqual([
      "https://acme-m02.example/",
      "https://acme-m02.example/about",
      "https://acme-m02.example/pricing",
    ]);
    expect(mockPrisma.businessProfileSource.deleteMany).not.toHaveBeenCalled();
    expect(profile.approvedSnapshot.companyName).toBe("Acme Workforce");
    expect(profile.approvedSnapshot.businessModel).toBe("B2B SaaS");
  });

  it("enforces RBAC and strict tenant isolation", async () => {
    await seedOrgAProfile();
    await request(app)
      .post("/api/v1/business-profile/approve")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id);

    // MEMBER cannot edit or approve in Org A
    const editDeny = await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ companyName: "Unauthorized Edit" });
    expect(editDeny.status).toBe(403);

    const approveDenyMember = await request(app)
      .post("/api/v1/business-profile/approve")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(approveDenyMember.status).toBe(403);

    // MANAGER cannot approve
    const approveDenyManager = await request(app)
      .post("/api/v1/business-profile/approve")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(approveDenyManager.status).toBe(403);

    // Org B owner (memberUser) sees no approved context in Org B
    const orgBRead = await request(app)
      .get("/api/v1/business-profile/approved-context")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgB.id);
    expect(orgBRead.status).toBe(409);

    // Org A owner cannot access Org B
    const crossTenantDeny = await request(app)
      .get("/api/v1/business-profile/approved-context")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgB.id);
    expect(crossTenantDeny.status).toBe(403);
  });

  it("ignores spoofed claim attribution metadata and requires explicit intent against a stored claim", async () => {
    await seedOrgAProfile();

    const spoofedAt = "2020-01-01T00:00:00.000Z";
    const beforeSave = Date.now();
    const res = await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        claims: [
          {
            field: "Core Tech",
            value: "Browser-based face recognition (verified)",
            sourceType: "USER_CONFIRMED",
            userConfirmed: true,
            confirmedByUserId: owner.id, // Spoofed actor — must be ignored!
            confirmedAt: spoofedAt, // Spoofed timestamp — must be ignored!
            originalAiValue: "Forged original value", // Spoofed provenance — must be ignored!
            originalAiSourceType: "UNKNOWN", // Spoofed type — must be ignored!
            evidence: "Forged evidence text", // Must preserve trusted DB evidence!
            sourceUrl: "https://acme-m02.example/",
          },
          {
            field: "Pricing",
            value: "SaaS subscription",
            sourceType: "USER_CONFIRMED", // Missing explicit userConfirmed: true
            sourceUrl: "https://acme-m02.example/pricing",
          },
          {
            field: "Fabricated Claim",
            value: "Zero competitors exist",
            sourceType: "USER_CONFIRMED",
            userConfirmed: true, // No matching stored claim — cannot be confirmed!
            sourceUrl: "https://acme-m02.example/made-up",
          },
        ],
      });

    expect(res.status).toBe(200);
    const [confirmed, missingIntent, fabricated] = res.body.profile.claims;

    // 1. Legitimate stored claim confirmed with server-derived actor/time & DB provenance
    expect(confirmed.sourceType).toBe("USER_CONFIRMED");
    expect(confirmed.userConfirmed).toBe(true);
    expect(confirmed.confirmedByUserId).toBe(manager.id);
    expect(confirmed.confirmedAt).not.toBe(spoofedAt);
    expect(Date.parse(confirmed.confirmedAt)).toBeGreaterThanOrEqual(beforeSave - 1000);
    expect(confirmed.originalAiValue).toBe("Browser-based face recognition");
    expect(confirmed.originalAiSourceType).toBe("SOURCE");
    expect(confirmed.evidence).toBe("Runs on any camera browser.");

    // 2. sourceType: "USER_CONFIRMED" without userConfirmed: true is downgraded
    expect(missingIntent.userConfirmed).toBe(false);
    expect(missingIntent.sourceType).toBe("INFERRED");
    expect(missingIntent.confirmedByUserId).toBeNull();
    expect(missingIntent.confirmedAt).toBeNull();

    // 3. Unseen fabricated claim cannot become USER_CONFIRMED
    expect(fabricated.userConfirmed).toBe(false);
    expect(fabricated.sourceType).toBe("INFERRED");
    expect(fabricated.confirmedByUserId).toBeNull();
    expect(fabricated.confirmedAt).toBeNull();

    // 4. Subsequent edit by owner re-stamps owner as confirmer while preserving original AI value
    const editRes = await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        claims: [
          {
            field: "Core Tech",
            value: "Browser-based face recognition (final)",
            sourceType: "USER_CONFIRMED",
            userConfirmed: true,
            sourceUrl: "https://acme-m02.example/",
          },
        ],
      });
    expect(editRes.status).toBe(200);
    const updated = editRes.body.profile.claims[0];
    expect(updated.confirmedByUserId).toBe(owner.id);
    expect(updated.originalAiValue).toBe("Browser-based face recognition");
    expect(updated.originalAiSourceType).toBe("SOURCE");

    // 5. Unauthorized MEMBER cannot confirm claims
    const unauthRes = await request(app)
      .put("/api/v1/business-profile")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        claims: [
          {
            field: "Core Tech",
            value: "Unauthorized confirmation",
            sourceType: "USER_CONFIRMED",
            userConfirmed: true,
            sourceUrl: "https://acme-m02.example/",
          },
        ],
      });
    expect(unauthRes.status).toBe(403);
  });
});
