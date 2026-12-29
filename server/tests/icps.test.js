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
  user: {
    findUnique: vi.fn(async ({ where }) => store.users.get(where.id) || null),
  },
  organization: {
    findUnique: vi.fn(async ({ where }) => store.organizations.get(where.id) || null),
  },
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
        const err = new Error("Unique constraint failed on (organizationId, name)");
        err.code = "P2002";
        throw err;
      }
      const row = {
        id: crypto.randomUUID(),
        activeVersionId: null,
        activatedAt: null,
        activatedByUserId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...data,
      };
      store.icps.set(row.id, row);
      return { ...row };
    }),
    findMany: vi.fn(async ({ where, skip = 0, take = 20 }) => {
      const items = Array.from(store.icps.values())
        .filter((x) => x.organizationId === where.organizationId)
        .filter((x) => (!where.status ? true : x.status === where.status))
        .slice(skip, skip + take)
        .map((x) => ({
          ...x,
          activeVersion: x.activeVersionId ? store.versions.get(x.activeVersionId) || null : null,
        }));
      return items;
    }),
    count: vi.fn(async ({ where }) => {
      return Array.from(store.icps.values())
        .filter((x) => x.organizationId === where.organizationId)
        .filter((x) => (!where.status ? true : x.status === where.status)).length;
    }),
    findFirst: vi.fn(async ({ where, include }) => {
      const row = store.icps.get(where.id);
      if (!row || (where.organizationId && row.organizationId !== where.organizationId)) {
        return null;
      }
      const out = { ...row };
      if (include?.activeVersion) {
        out.activeVersion = row.activeVersionId ? store.versions.get(row.activeVersionId) || null : null;
      }
      return out;
    }),
    update: vi.fn(async ({ where, data, include }) => {
      const row = store.icps.get(where.id);
      if (!row) throw new Error("ICP not found");
      if (data.name && data.name !== row.name) {
        const dup = Array.from(store.icps.values()).find(
          (x) => x.organizationId === row.organizationId && x.name === data.name && x.id !== row.id
        );
        if (dup) {
          const err = new Error("Unique constraint failed on (organizationId, name)");
          err.code = "P2002";
          throw err;
        }
      }
      const updated = { ...row, ...data, updatedAt: new Date() };
      store.icps.set(row.id, updated);
      const out = { ...updated };
      if (include?.activeVersion) {
        out.activeVersion = updated.activeVersionId ? store.versions.get(updated.activeVersionId) || null : null;
      }
      return out;
    }),
  },
  icpVersion: {
    create: vi.fn(async ({ data }) => {
      const dup = Array.from(store.versions.values()).find(
        (v) => v.icpProfileId === data.icpProfileId && v.version === data.version
      );
      if (dup) {
        const err = new Error("Unique constraint failed on (icpProfileId, version)");
        err.code = "P2002";
        throw err;
      }
      const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
      store.versions.set(row.id, row);
      return { ...row };
    }),
    findFirst: vi.fn(async ({ where }) => {
      const row = store.versions.get(where.id);
      if (!row) return null;
      if (where.icpProfileId && row.icpProfileId !== where.icpProfileId) return null;
      if (where.organizationId && row.organizationId !== where.organizationId) return null;
      return { ...row };
    }),
    findMany: vi.fn(async ({ where, skip = 0, take = 20 }) => {
      return Array.from(store.versions.values())
        .filter((v) => v.icpProfileId === where.icpProfileId && v.organizationId === where.organizationId)
        .sort((a, b) => b.version - a.version)
        .slice(skip, skip + take);
    }),
    count: vi.fn(async ({ where }) => {
      return Array.from(store.versions.values()).filter(
        (v) => v.icpProfileId === where.icpProfileId && v.organizationId === where.organizationId
      ).length;
    }),
  },
  $executeRaw: vi.fn(async () => 0),
  $transaction: vi.fn(async (fn) => fn(mockPrisma)),
};

vi.mock("../src/config/prisma.js", () => ({
  default: mockPrisma,
  prisma: mockPrisma,
}));

const { default: app } = await import("../src/app.js");
const { signAccessToken } = await import("../src/modules/auth/token.util.js");

describe("M03-T002 ICP APIs (Create, List, Get, Update, Activate, Archive, Versions)", () => {
  const owner = { id: "11111111-1111-4111-8111-111111111111", email: "owner@icp.local", name: "Owner", status: "ACTIVE" };
  const manager = { id: "22222222-2222-4222-8222-222222222222", email: "manager@icp.local", name: "Manager", status: "ACTIVE" };
  const member = { id: "33333333-3333-4333-8333-333333333333", email: "member@icp.local", name: "Member", status: "ACTIVE" };
  const orgA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Org A", slug: "org-a", status: "ACTIVE" };
  const orgB = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Org B", slug: "org-b", status: "ACTIVE" };

  let ownerToken;
  let managerToken;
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

  it("creates multiple ICPs with initial v1 snapshot and rejects duplicate names in same org", async () => {
    const res1 = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        name: "Mid-Market SaaS",
        industries: ["SaaS"],
        geographies: ["India"],
        companySizes: ["51-200"],
        jobTitles: ["VP Sales"],
      });

    expect(res1.status).toBe(201);
    expect(res1.body.icp.currentVersion).toBe(1);
    expect(res1.body.icp.status).toBe("DRAFT");
    expect(res1.body.version.version).toBe(1);
    expect(res1.body.version.snapshot.industries).toEqual(["SaaS"]);

    const res2 = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "Enterprise EdTech", industries: ["Education"] });
    expect(res2.status).toBe(201);

    const dup = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "Mid-Market SaaS" });
    expect(dup.status).toBe(409);

    // Same name allowed in Org B
    const orgBRes = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgB.id)
      .send({ name: "Mid-Market SaaS" });
    expect(orgBRes.status).toBe(201);

    // List Org A returns only Org A ICPs (2)
    const listRes = await request(app)
      .get("/api/v1/icps?page=1&limit=10")
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(2);
    expect(store.auditLogs.some((a) => a.action === "icp.created")).toBe(true);
  });

  it("updates create a new immutable version while preserving previous snapshots", async () => {
    const createRes = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "Growth Teams", industries: ["SaaS"], geographies: ["India"] });

    const icpId = createRes.body.icp.id;
    const v1Id = createRes.body.version.id;

    // No-op update does not bump version
    const noopRes = await request(app)
      .put(`/api/v1/icps/${icpId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ industries: ["SaaS"] });
    expect(noopRes.status).toBe(200);
    expect(noopRes.body.unchanged).toBe(true);
    expect(noopRes.body.icp.currentVersion).toBe(1);

    // Meaningful update creates v2
    const updateRes = await request(app)
      .put(`/api/v1/icps/${icpId}`)
      .set("Authorization", `Bearer ${managerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({
        industries: ["SaaS", "FinTech"],
        geographies: ["India", "US"],
        changeNote: "Added FinTech + US",
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.unchanged).toBe(false);
    expect(updateRes.body.icp.currentVersion).toBe(2);
    expect(updateRes.body.version.version).toBe(2);

    // v1 snapshot remains completely unchanged
    const v1Res = await request(app)
      .get(`/api/v1/icps/${icpId}/versions/${v1Id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(v1Res.status).toBe(200);
    expect(v1Res.body.version.snapshot.industries).toEqual(["SaaS"]);
    expect(v1Res.body.version.snapshot.geographies).toEqual(["India"]);

    // Version history lists v2 then v1
    const histRes = await request(app)
      .get(`/api/v1/icps/${icpId}/versions`)
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(histRes.status).toBe(200);
    expect(histRes.body.total).toBe(2);
    expect(histRes.body.items.map((v) => v.version)).toEqual([2, 1]);
    expect(store.auditLogs.some((a) => a.action === "icp.updated")).toBe(true);
  });

  it("activates own version, rejects another ICP's version, and archives without losing history", async () => {
    const icpA = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "ICP Alpha" });
    const icpB = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "ICP Beta" });

    // Reject activating ICP B's version on ICP A
    const crossActivate = await request(app)
      .post(`/api/v1/icps/${icpA.body.icp.id}/activate`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ versionId: icpB.body.version.id });
    expect(crossActivate.status).toBe(404);

    // Activate valid own version
    const activateRes = await request(app)
      .post(`/api/v1/icps/${icpA.body.icp.id}/activate`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ versionId: icpA.body.version.id });
    expect(activateRes.status).toBe(200);
    expect(activateRes.body.icp.status).toBe("ACTIVE");
    expect(activateRes.body.icp.activeVersionId).toBe(icpA.body.version.id);
    expect(activateRes.body.icp.activatedByUserId).toBe(owner.id);
    expect(activateRes.body.icp.activatedAt).toBeTruthy();

    // Archive safely detaches activeVersionId and keeps version history intact
    const archiveRes = await request(app)
      .post(`/api/v1/icps/${icpA.body.icp.id}/archive`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.icp.status).toBe("ARCHIVED");
    expect(archiveRes.body.icp.activeVersionId).toBeNull();

    const histAfter = await request(app)
      .get(`/api/v1/icps/${icpA.body.icp.id}/versions`)
      .set("Authorization", `Bearer ${memberToken}`)
      .set("X-Organization-Id", orgA.id);
    expect(histAfter.status).toBe(200);
    expect(histAfter.body.total).toBe(1);

    // Cannot edit or re-activate archived ICP
    const editArchived = await request(app)
      .put(`/api/v1/icps/${icpA.body.icp.id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ description: "Should fail" });
    expect(editArchived.status).toBe(409);

    expect(store.auditLogs.some((a) => a.action === "icp.activated")).toBe(true);
    expect(store.auditLogs.some((a) => a.action === "icp.archived")).toBe(true);
  });

  it("enforces RBAC and strict cross-tenant isolation", async () => {
    const icpA = await request(app)
      .post("/api/v1/icps")
      .set("Authorization", `Bearer ${ownerToken}`)
      .set("X-Organization-Id", orgA.id)
      .send({ name: "Tenant A ICP" });

    // MEMBER cannot create/update/activate/archive in Org A
    expect(
      (await request(app).post("/api/v1/icps").set("Authorization", `Bearer ${memberToken}`).set("X-Organization-Id", orgA.id).send({ name: "Nope" })).status
    ).toBe(403);
    expect(
      (await request(app).put(`/api/v1/icps/${icpA.body.icp.id}`).set("Authorization", `Bearer ${memberToken}`).set("X-Organization-Id", orgA.id).send({ description: "Nope" })).status
    ).toBe(403);
    expect(
      (await request(app).post(`/api/v1/icps/${icpA.body.icp.id}/activate`).set("Authorization", `Bearer ${memberToken}`).set("X-Organization-Id", orgA.id).send({ versionId: icpA.body.version.id })).status
    ).toBe(403);

    // MANAGER cannot activate or archive
    expect(
      (await request(app).post(`/api/v1/icps/${icpA.body.icp.id}/activate`).set("Authorization", `Bearer ${managerToken}`).set("X-Organization-Id", orgA.id).send({ versionId: icpA.body.version.id })).status
    ).toBe(403);
    expect(
      (await request(app).post(`/api/v1/icps/${icpA.body.icp.id}/archive`).set("Authorization", `Bearer ${managerToken}`).set("X-Organization-Id", orgA.id)).status
    ).toBe(403);

    // Org B owner cannot read Org A's ICP via Org B scope
    expect(
      (await request(app).get(`/api/v1/icps/${icpA.body.icp.id}`).set("Authorization", `Bearer ${memberToken}`).set("X-Organization-Id", orgB.id)).status
    ).toBe(404);

    // Org A owner cannot pass Org B's X-Organization-Id
    expect(
      (await request(app).get("/api/v1/icps").set("Authorization", `Bearer ${ownerToken}`).set("X-Organization-Id", orgB.id)).status
    ).toBe(403);
  });
});
