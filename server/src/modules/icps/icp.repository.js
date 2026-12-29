import prisma from "../../config/prisma.js";

const CRITERIA_KEYS = [
  "name",
  "description",
  "industries",
  "geographies",
  "companySizes",
  "jobTitles",
  "departments",
  "seniorities",
  "keywords",
  "exclusions",
  "signals",
  "evidence",
  "metadata",
];

export function buildIcpSnapshot(icp, { businessProfileVersion = null, changeNote = null } = {}) {
  return {
    name: icp.name,
    description: icp.description ?? null,
    origin: icp.origin ?? "MANUAL",
    industries: Array.isArray(icp.industries) ? icp.industries : [],
    geographies: Array.isArray(icp.geographies) ? icp.geographies : [],
    companySizes: Array.isArray(icp.companySizes) ? icp.companySizes : [],
    jobTitles: Array.isArray(icp.jobTitles) ? icp.jobTitles : [],
    departments: Array.isArray(icp.departments) ? icp.departments : [],
    seniorities: Array.isArray(icp.seniorities) ? icp.seniorities : [],
    keywords: Array.isArray(icp.keywords) ? icp.keywords : [],
    exclusions: Array.isArray(icp.exclusions) ? icp.exclusions : [],
    signals: Array.isArray(icp.signals) ? icp.signals : [],
    evidence: Array.isArray(icp.evidence) ? icp.evidence : [],
    metadata: icp.metadata ?? null,
    businessProfileVersion,
    changeNote,
  };
}

function hasMeaningfulChange(existing, updates) {
  for (const key of CRITERIA_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(updates, key)) continue;
    const prevVal = existing[key] ?? null;
    const nextVal = updates[key] ?? null;
    if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
      return true;
    }
  }
  return false;
}

export async function createIcpWithInitialVersion({
  organizationId,
  data,
  actorUserId,
}) {
  return prisma.$transaction(async (tx) => {
    // Optionally link to the org's current approved BusinessProfile without requiring it for manual ICPs
    const bp = data.businessProfileId
      ? await tx.businessProfile.findFirst({
          where: { id: data.businessProfileId, organizationId },
          select: { id: true, version: true, approvedSnapshot: true },
        })
      : await tx.businessProfile.findUnique({
          where: { organizationId },
          select: { id: true, version: true, approvedSnapshot: true },
        });

    const businessProfileVersion = bp?.approvedSnapshot?.version ?? bp?.version ?? null;
    const snapshot = buildIcpSnapshot(data, {
      businessProfileVersion,
      changeNote: data.changeNote ?? "Initial version",
    });

    const icp = await tx.icpProfile.create({
      data: {
        organizationId,
        businessProfileId: bp?.id ?? null,
        name: data.name,
        description: data.description ?? null,
        status: "DRAFT",
        origin: data.origin ?? "MANUAL",
        currentVersion: 1,
        industries: data.industries ?? [],
        geographies: data.geographies ?? [],
        companySizes: data.companySizes ?? [],
        jobTitles: data.jobTitles ?? [],
        departments: data.departments ?? [],
        seniorities: data.seniorities ?? [],
        keywords: data.keywords ?? [],
        exclusions: data.exclusions ?? [],
        signals: data.signals ?? [],
        evidence: data.evidence ?? [],
        metadata: data.metadata ?? null,
        createdByUserId: actorUserId,
      },
    });

    const initialVersion = await tx.icpVersion.create({
      data: {
        organizationId,
        icpProfileId: icp.id,
        version: 1,
        status: "DRAFT",
        origin: icp.origin,
        businessProfileVersion,
        snapshot,
        changeNote: data.changeNote ?? "Initial version",
        createdByUserId: actorUserId,
      },
    });

    return { icp, version: initialVersion };
  });
}

export async function listIcpsByOrg({
  organizationId,
  status = null,
  page = 1,
  limit = 20,
}) {
  const where = {
    organizationId,
    ...(status ? { status } : {}),
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.icpProfile.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        activeVersion: {
          select: { id: true, version: true, status: true, createdAt: true },
        },
        createdBy: {
          select: { id: true, email: true, name: true },
        },
      },
    }),
    prisma.icpProfile.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function findIcpByIdScoped({ id, organizationId }) {
  return prisma.icpProfile.findFirst({
    where: { id, organizationId },
    include: {
      activeVersion: true,
      createdBy: { select: { id: true, email: true, name: true } },
      activatedBy: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function updateIcpWithNewVersion({
  id,
  organizationId,
  data,
  changeNote = null,
  actorUserId,
}) {
  return prisma.$transaction(async (tx) => {
    // Row-level lock prevents concurrent updates from colliding on (icpProfileId, version)
    if (typeof tx.$executeRaw === "function") {
      await tx.$executeRaw`SELECT id FROM "IcpProfile" WHERE "id" = ${id} AND "organizationId" = ${organizationId} FOR UPDATE`;
    }

    const existing = await tx.icpProfile.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      return { notFound: true };
    }
    if (existing.status === "ARCHIVED") {
      return { archived: true };
    }

    if (!hasMeaningfulChange(existing, data)) {
      return { icp: existing, version: null, unchanged: true };
    }

    const nextVersion = existing.currentVersion + 1;
    const merged = {
      ...existing,
      ...data,
    };

    const bp = existing.businessProfileId
      ? await tx.businessProfile.findFirst({
          where: { id: existing.businessProfileId, organizationId },
          select: { version: true, approvedSnapshot: true },
        })
      : null;
    const businessProfileVersion = bp?.approvedSnapshot?.version ?? bp?.version ?? null;

    const updated = await tx.icpProfile.update({
      where: { id: existing.id },
      data: {
        ...data,
        currentVersion: nextVersion,
        // Note: activeVersionId remains pinned to the previously activated immutable snapshot!
      },
      include: {
        activeVersion: {
          select: { id: true, version: true, status: true, createdAt: true },
        },
      },
    });

    const newVersion = await tx.icpVersion.create({
      data: {
        organizationId,
        icpProfileId: existing.id,
        version: nextVersion,
        status: "DRAFT",
        origin: existing.origin,
        businessProfileVersion,
        snapshot: buildIcpSnapshot(merged, {
          businessProfileVersion,
          changeNote,
        }),
        changeNote,
        createdByUserId: actorUserId,
      },
    });

    return { icp: updated, version: newVersion, unchanged: false };
  });
}

export async function activateIcpVersion({
  id,
  versionId,
  organizationId,
  actorUserId,
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.icpProfile.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      return { notFound: true };
    }
    if (existing.status === "ARCHIVED") {
      return { archived: true };
    }

    const version = await tx.icpVersion.findFirst({
      where: {
        id: versionId,
        icpProfileId: id,
        organizationId,
      },
    });
    if (!version) {
      return { invalidVersion: true };
    }

    const now = new Date();
    const updated = await tx.icpProfile.update({
      where: { id: existing.id },
      data: {
        status: "ACTIVE",
        activeVersionId: version.id,
        activatedAt: now,
        activatedByUserId: actorUserId,
      },
      include: {
        activeVersion: true,
        activatedBy: { select: { id: true, email: true, name: true } },
      },
    });

    return { icp: updated, version };
  });
}

export async function archiveIcp({ id, organizationId }) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.icpProfile.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      return { notFound: true };
    }

    // Safely detach activeVersionId so composite FK remains satisfied while preserving ALL IcpVersion rows
    const updated = await tx.icpProfile.update({
      where: { id: existing.id },
      data: {
        status: "ARCHIVED",
        activeVersionId: null,
      },
    });

    return { icp: updated, previousActiveVersionId: existing.activeVersionId };
  });
}

export async function listIcpVersionsScoped({
  icpProfileId,
  organizationId,
  page = 1,
  limit = 20,
}) {
  const icp = await prisma.icpProfile.findFirst({
    where: { id: icpProfileId, organizationId },
    select: { id: true },
  });
  if (!icp) return null;

  const where = { icpProfileId, organizationId };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.icpVersion.findMany({
      where,
      skip,
      take: limit,
      orderBy: { version: "desc" },
      include: {
        createdBy: { select: { id: true, email: true, name: true } },
      },
    }),
    prisma.icpVersion.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function findIcpVersionByIdScoped({
  icpProfileId,
  versionId,
  organizationId,
}) {
  return prisma.icpVersion.findFirst({
    where: {
      id: versionId,
      icpProfileId,
      organizationId,
    },
    include: {
      createdBy: { select: { id: true, email: true, name: true } },
    },
  });
}
