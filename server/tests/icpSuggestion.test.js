import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import crypto from "node:crypto";

const store = {
  users: new Map(),
  organizations: new Map(),
  memberships: [],
  businessProfiles: new Map(),
  icps: new Map(),
  versions: new Map(),
  auditLogs: [],
};

const mockPrisma = {
  user: { findUnique: vi.fn(async ({ where }) => store.users.get(where.id) || null) },
  organization: { findUnique: vi.fn(async ({ where }) => store.organizations.get(where.id) || null) },
  membership: {
    findUnique: vi.fn(async ({ where }) => {
      const k = where.organizationId_userId;
      if (!k) return null;
      const m = store.memberships.find(
        (x) => x.organizationId === k.organizationId && x.userId === k.userId
      );
      return m ? { ...m, organization: store.organizations.get(m.organizationId) || null } : null;
    }),
  },
  auditLog: {
    create: vi.fn(async ({ data }) => {
      const row = { id: crypto.randomUUID(), ...data, createdAt: new Date() };
      store.auditLogs.push(row);
      return row;
    }),
  },
  businessProfile: {
    findUnique: vi.fn(async ({ where }) => store.businessProfiles.get(where.organizationId) || null),
    findFirst: vi.fn(async ({ where }) => {
      const bp = store.businessProfiles.get(where.organizationId);
      if (!bp) return null;
      return where.id && bp.id !== where.id ? null : bp;
    }),
  },
  icpProfile: {
    create: vi.fn(async ({ data }) => {
      const dup = Array.from(store.icps.values()).find(
        (x) => x.organizationId === data.organizationId && x.name === data.name
      );
      if (dup) {
        const err = new Error("Duplicate ICP name");
        err.code = "P2002";
        throw err;
      }
      const row = { id: crypto.randomUUID(), activeVersionId: null, createdAt: new Date(), updatedAt: new Date(), ...data };
      store.icps.set(row.id, row);
      return { ...row };
    }),
    findMany: vi.fn(async ({ where }) =>
      Array.from(store.icps.values()).filter((x) => x.organizationId === where.organizationId)
    ),
    count: vi.fn(async ({ where }) =>
      Array.from(store.icps.values()).filter((x) => x.organizationId === where.organizationId).length
    ),
  },
  icpVersion: {
    create: vi.fn(async ({ data }) => {
      const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      store.versions.set(row.id, row);
      return { ...row };
    }),
  },
  $transaction: vi.fn(async (fn) => fn(mockPrisma)),
};

vi.mock("../src/config/prisma.js", () => ({
  default: mockPrisma,
  prisma: mockPrisma,
}));

const { setAiAdapterForTesting } = await import("../src/modules/ai/ai.gateway.js");
const { generateIcpSuggestions, sanitizeIcpSuggestions } = await import(
  "../src/modules/ai/icpSuggestion.ai.js"
);
const { default: app } = await import("../src/app.js");
const { signAccessToken } = await import("../src/modules/auth/token.util.js");

const APPROVED_CONTEXT = {
  companyName: "Attendify",
  websiteUrl: "https://www.attendify.co.in/",
  description: "Smart Attendance & Workforce Management Platform",
  productsServices: ["Face Recognition Attendance"],
  productFeatures: ["Browser-based face scan", "500ms check-in", "Anti-spoofing"],
  valueProposition: "Zero-hardware attendance from any camera.",
  problemsSolved: ["Proxy attendance", "Manual spreadsheets"],
  industriesServed: ["Education", "Enterprise"],
  targetCustomers: "Colleges, intern cohorts, and multi-branch teams",
  buyerPersonas: ["HR Manager", "Campus Dean"],
  targetGeography: "India",
  businessModel: "B2B SaaS",
  differentiators: ["Zero hardware"],
  preferredLanguage: "en",
  messagingTone: "Clear and practical",
  claims: [
    {
      field: "Core Tech",
      value: "Browser-based facial recognition",
      sourceType: "USER_CONFIRMED",
      confidence: "HIGH",
      userConfirmed: true,
      sourceUrl: "https://www.attendify.co.in/",
      evidence: "Runs on any device with a camera.",
    },
  ],
  sources: [
    {
      sourceUrl: "https://www.attendify.co.in/",
      title: "Attendify Home",
      contentExcerpt: "Smart Attendance. Just Look & Sign In.",
    },
  ],
  analysisMeta: {
    crawl: { discoveredCount: 7, fetchedCount: 5, isSpaDetected: true },
  },
  version: 4,
};

function makeValidPayload() {
  return {
    suggestions: [
      {
        name: "Indian Higher Education Colleges",
        description: "Multi-department colleges eliminating proxy attendance.",
        industries: ["Education"],
        geographies: ["India"],
        companySizes: ["51-500"],
        jobTitles: ["Campus Dean", "Registrar"],
        departments: ["Administration"],
        seniorities: ["Director", "VP"],
        keywords: ["attendance", "college ERP"],
        exclusions: ["K-12 micro tutors"],
        signals: ["Hiring admin staff"],
        evidence: [
          {
            field: "Target Audience",
            value: "Colleges explicitly mentioned",
            sourceType: "SOURCE",
            confidence: "HIGH",
            sourceUrl: "https://www.attendify.co.in/",
            excerpt: "Built for colleges",
          },
          {
            field: "Core Tech",
            value: "Browser-based facial recognition",
            sourceType: "USER_CONFIRMED",
            confidence: "HIGH",
            sourceUrl: "https://www.attendify.co.in/",
            excerpt: "Runs on any device with a camera.",
          },
          {
            field: "Fabricated Link",
            value: "Should downgrade to INFERRED",
            sourceType: "SOURCE",
            confidence: "HIGH",
            sourceUrl: "https://unfetched-site.example/",
            excerpt: "Unverified link",
          },
        ],
        rationale: "Directly matches target audience evidence.",
        confidence: "HIGH",
        assumptions: ["Budget approved annually before semester"],
        limitations: ["Pricing tiers not specified"],
      },
      {
        name: "Multi-Branch SMB Operations",
        description: "Teams across distributed offices needing zero-hardware check-in.",
        industries: ["Operations", "Retail"],
        geographies: ["India"],
        companySizes: ["50-250"],
        jobTitles: ["HR Manager", "Operations Head"],
        departments: ["HR", "Operations"],
        seniorities: ["Manager", "Head"],
        keywords: ["workforce attendance", "remote branches"],
        exclusions: ["Solo freelancers"],
        signals: ["Opening new branch"],
        evidence: [
          {
            field: "Multi-branch",
            value: "Multi-branch teams served",
            sourceType: "INFERRED",
            confidence: "MEDIUM",
            sourceUrl: null,
            excerpt: null,
          },
          {
            field: "Budget",
            value: "Not disclosed",
            sourceType: "UNKNOWN",
            confidence: "LOW",
            sourceUrl: null,
            excerpt: null,
          },
        ],
        rationale: "Zero-hardware rollout fits distributed branches.",
        confidence: "MEDIUM",
        assumptions: ["Branch staff carry smartphones"],
        limitations: ["Geography outside India unknown"],
      },
      // Duplicate name — must be deduplicated cleanly
      {
        name: "indian higher education colleges",
        description: "Duplicate suggestion",
        industries: ["Education"],
        geographies: ["India"],
        companySizes: [],
        jobTitles: ["Dean"],
        departments: [],
        seniorities: [],
        keywords: [],
        exclusions: [],
        signals: [],
        evidence: [],
        rationale: "Dup",
        confidence: "LOW",
        assumptions: [],
        limitations: [],
      },
    ],
  };
}

describe("M03-T003 AI-Suggested ICP Generation", () => {
  const owner = { id: "11111111-1111-4111-8111-111111111111", email: "owner@ai-icp.local", name: "Owner", status: "ACTIVE" };
  const member = { id: "22222222-2222-4222-8222-222222222222", email: "member@ai-icp.local", name: "Member", status: "ACTIVE" };
  const orgA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Org A", slug: "org-a", status: "ACTIVE" };
  const orgB = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Org B", slug: "org-b", status: "ACTIVE" };

  let ownerToken;
  let memberToken;

  beforeEach(() => {
    store.users.clear();
    store.organizations.clear();
    store.memberships = [];
    store.businessProfiles.clear();
    store.icps.clear();
    store.versions.clear();
    store.auditLogs = [];

    store.users.set(owner.id, owner);
    store.users.set(member.id, member);
    store.organizations.set(orgA.id, orgA);
    store.organizations.set(orgB.id, orgB);

    store.memberships.push(
      { organizationId: orgA.id, userId: owner.id, role: "OWNER", status: "ACTIVE" },
      { organizationId: orgA.id, userId: member.id, role: "MEMBER", status: "ACTIVE" },
      { organizationId: orgB.id, userId: member.id, role: "OWNER", status: "ACTIVE" }
    );

    ownerToken = signAccessToken(owner);
    memberToken = signAccessToken(member);
    setAiAdapterForTesting(null);
  });

  it("uses sarvam-105b config, deduplicates names, preserves sourceType/confidence, and downgrades unverified URLs", async () => {
    const completeChat = vi.fn().mockResolvedValue({
      provider: "sarvam",
      model: "sarvam-105b",
      content: JSON.stringify(makeValidPayload()),
      latencyMs: 320,
      usage: { promptTokens: 400, completionTokens: 600, totalTokens: 1000, reasoningTokens: 0 },
    });

    const result = await generateIcpSuggestions({
      approvedContext: APPROVED_CONTEXT,
      maxSuggestions: 4,
      adapter: { provider: "sarvam", completeChat },
      model: "sarvam-105b",
    });

    expect(completeChat).toHaveBeenCalledTimes(1);
    const callArgs = completeChat.mock.calls[0][0];
    expect(callArgs.model).toBe("sarvam-105b");
    expect(callArgs.maxTokens).toBe(4096);
    expect(callArgs.responseFormat).toEqual({ type: "json_object" });

    // 3rd duplicate name dropped
    expect(result.suggestions).toHaveLength(2);
    const ev = result.suggestions[0].evidence;
    expect(ev[0].sourceType).toBe("SOURCE");
    expect(ev[1].sourceType).toBe("USER_CONFIRMED");
    // Unfetched URL downgraded safely
    expect(ev[2].sourceType).toBe("INFERRED");
    expect(ev[2].sourceUrl).toBeNull();
    expect(result.suggestions[1].evidence[0].sourceType).toBe("INFERRED");
    expect(result.suggestions[1].evidence[1].sourceType).toBe("UNKNOWN");
  });

  it("retries once on malformed/empty JSON then throws AI_INVALID_OUTPUT", async () => {
    const badAdapter = {
      provider: "sarvam",
      completeChat: vi.fn().mockResolvedValue({
        provider: "sarvam",
        model: "sarvam-105b",
        content: "{ broken json",
        latencyMs: 10,
        usage: null,
      }),
    };

    await expect(
      generateIcpSuggestions({ approvedContext: APPROVED_CONTEXT, adapter: badAdapter })
    ).rejects.toThrow(/malformed JSON/i);
    expect(badAdapter.completeChat).toHaveBeenCalledTimes(2);
  });

  it("rejects POST /api/v1/icps/suggest when no approved business profile exists", async () => {
    const res = await request(app)
      .post("/api/v1/icps/suggest")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ maxSuggestions: 3 });

    expect(res.status).toBe(409);
  });

  it("saves AI suggestions as DRAFT + AI_SUGGESTED, skips duplicates on retry, never auto-activates, and logs audit event", async () => {
    store.businessProfiles.set(orgA.id, {
      id: "bp-org-a",
      organizationId: orgA.id,
      version: 4,
      approvedSnapshot: APPROVED_CONTEXT,
    });

    setAiAdapterForTesting({
      provider: "sarvam",
      completeChat: vi.fn().mockResolvedValue({
        provider: "sarvam",
        model: "sarvam-105b",
        content: JSON.stringify(makeValidPayload()),
        latencyMs: 510,
        usage: { promptTokens: 450, completionTokens: 700, totalTokens: 1150, reasoningTokens: 0 },
      }),
    });

    // First call creates 2 distinct DRAFT ICPs
    const res1 = await request(app)
      .post("/api/v1/icps/suggest")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ maxSuggestions: 4 });

    expect(res1.status).toBe(201);
    expect(res1.body.created).toHaveLength(2);
    expect(res1.body.skippedDuplicates).toHaveLength(0);
    for (const item of res1.body.created) {
      expect(item.status).toBe("DRAFT");
      expect(item.origin).toBe("AI_SUGGESTED");
      expect(item.version).toBe(1);
      const saved = store.icps.get(item.id);
      expect(saved.activeVersionId).toBeNull();
      expect(saved.metadata.rationale).toBeTruthy();
      expect(saved.metadata.assumptions).toBeDefined();
      expect(saved.metadata.limitations).toBeDefined();
    }

    // Retry skips existing names instead of creating duplicates or failing
    const res2 = await request(app)
      .post("/api/v1/icps/suggest")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ maxSuggestions: 4 });

    expect(res2.status).toBe(201);
    expect(res2.body.created).toHaveLength(0);
    expect(res2.body.skippedDuplicates).toHaveLength(2);
    expect(store.auditLogs.some((a) => a.action === "icp.ai_suggested")).toBe(true);
  });

  it("enforces RBAC and tenant isolation on POST /api/v1/icps/suggest", async () => {
    store.businessProfiles.set(orgA.id, {
      id: "bp-org-a",
      organizationId: orgA.id,
      version: 4,
      approvedSnapshot: APPROVED_CONTEXT,
    });

    const memberDeny = await request(app)
      .post("/api/v1/icps/suggest")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ maxSuggestions: 3 });
    expect(memberDeny.status).toBe(403);

    const crossTenantDeny = await request(app)
      .post("/api/v1/icps/suggest")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgB.id)
      .send({ maxSuggestions: 3 });
    expect(crossTenantDeny.status).toBe(403);

    // sanitizeIcpSuggestions direct export sanity check
    expect(sanitizeIcpSuggestions([], APPROVED_CONTEXT)).toEqual([]);
  });

  it("blocks AI-fabricated USER_CONFIRMED, preserves genuine M02 USER_CONFIRMED provenance, and never upgrades confidence", () => {
    const contextWithMediumConfirmed = {
      ...APPROVED_CONTEXT,
      claims: [
        {
          field: "Deployment Speed",
          value: "Live in under 10 minutes",
          sourceType: "USER_CONFIRMED",
          confidence: "MEDIUM",
          userConfirmed: true,
          sourceUrl: "https://www.attendify.co.in/",
          evidence: "Customer confirmed 10-minute setup.",
        },
        {
          field: "Pricing Tier",
          value: "Unknown pricing",
          sourceType: "UNKNOWN",
          confidence: "LOW",
          userConfirmed: false,
          sourceUrl: null,
          evidence: null,
        },
      ],
    };

    const [sanitized] = sanitizeIcpSuggestions(
      [
        {
          name: "Evidence Integrity Test ICP",
          description: "Testing evidence sanitization",
          industries: [],
          geographies: [],
          companySizes: [],
          jobTitles: [],
          departments: [],
          seniorities: [],
          keywords: [],
          exclusions: [],
          signals: [],
          rationale: "Test",
          confidence: "MEDIUM",
          assumptions: [],
          limitations: [],
          evidence: [
            // 1. Fabricated USER_CONFIRMED -> MUST downgrade to INFERRED + cap confidence
            {
              field: "Fake Claim",
              value: "AI says user confirmed 10,000 customers",
              sourceType: "USER_CONFIRMED",
              confidence: "HIGH",
              sourceUrl: "https://www.attendify.co.in/",
              excerpt: "Fabricated",
            },
            // 2. UNKNOWN claim misrepresented as USER_CONFIRMED -> MUST downgrade
            {
              field: "Pricing Tier",
              value: "Unknown pricing",
              sourceType: "USER_CONFIRMED",
              confidence: "HIGH",
              sourceUrl: null,
              excerpt: null,
            },
            // 3. Genuine M02 USER_CONFIRMED claim where AI tries to upgrade confidence to HIGH -> MUST keep MEDIUM & original evidence
            {
              field: "Deployment Speed",
              value: "Live in under 10 minutes",
              sourceType: "USER_CONFIRMED",
              confidence: "HIGH",
              sourceUrl: "https://www.attendify.co.in/",
              excerpt: "AI altered quote",
            },
            // 4. SOURCE with missing sourceUrl -> MUST downgrade to INFERRED
            {
              field: "No URL Source",
              value: "Claim without URL",
              sourceType: "SOURCE",
              confidence: "HIGH",
              sourceUrl: null,
              excerpt: "Missing URL",
            },
          ],
        },
      ],
      contextWithMediumConfirmed
    );

    // 1. Fabricated USER_CONFIRMED downgraded
    expect(sanitized.evidence[0].sourceType).toBe("INFERRED");
    expect(sanitized.evidence[0].sourceUrl).toBeNull();
    expect(sanitized.evidence[0].confidence).toBe("MEDIUM");
    expect(sanitized.evidence[0].sanitizedReason).toBe("unverified_user_confirmed");

    // 2. UNKNOWN claim cannot become USER_CONFIRMED
    expect(sanitized.evidence[1].sourceType).toBe("INFERRED");
    expect(sanitized.evidence[1].confidence).toBe("MEDIUM");

    // 3. Genuine M02 USER_CONFIRMED kept with original evidence & un-upgraded MEDIUM confidence
    expect(sanitized.evidence[2].sourceType).toBe("USER_CONFIRMED");
    expect(sanitized.evidence[2].confidence).toBe("MEDIUM");
    expect(sanitized.evidence[2].excerpt).toBe("Customer confirmed 10-minute setup.");

    // 4. SOURCE without URL downgraded
    expect(sanitized.evidence[3].sourceType).toBe("INFERRED");
    expect(sanitized.evidence[3].sourceUrl).toBeNull();
    expect(sanitized.evidence[3].confidence).toBe("MEDIUM");
    expect(sanitized.evidence[3].sanitizedReason).toBe("unverified_source_url");
  });
});
