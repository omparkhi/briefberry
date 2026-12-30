import prisma from "../../config/prisma.js";

export async function findBusinessProfileByOrg(organizationId) {
  return prisma.businessProfile.findUnique({
    where: { organizationId },
    include: {
      sources: {
        orderBy: { fetchedAt: "desc" },
      },
      versions: {
        orderBy: { version: "desc" },
        take: 20,
        include: {
          createdBy: {
            select: { id: true, email: true, name: true },
          },
        },
      },
      approvedBy: {
        select: { id: true, email: true, name: true },
      },
    },
  });
}

export async function findLatestAnalysisJobByOrg(organizationId) {
  return prisma.websiteAnalysisJob.findFirst({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findActiveAnalysisJobByKey(organizationId, idempotencyKey) {
  return prisma.websiteAnalysisJob.findFirst({
    where: {
      organizationId,
      idempotencyKey,
      status: { in: ["QUEUED", "PROCESSING"] },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findAnalysisJobScoped(jobId, organizationId) {
  return prisma.websiteAnalysisJob.findFirst({
    where: {
      id: jobId,
      organizationId,
    },
  });
}

export async function createAnalysisJob(data) {
  return prisma.websiteAnalysisJob.create({ data });
}

export async function updateAnalysisJob(jobId, data) {
  return prisma.websiteAnalysisJob.update({
    where: { id: jobId },
    data,
  });
}

const INTELLIGENCE_KEYS = [
  "productFeatures",
  "buyerPersonas",
  "problemsSolved",
  "differentiators",
  "industriesServed",
  "businessModel",
];

function extractIntelligence(analysisMeta, fallback = {}) {
  const existing = analysisMeta?.intelligence && typeof analysisMeta.intelligence === "object"
    ? analysisMeta.intelligence
    : {};

  return {
    productFeatures: Array.isArray(fallback.productFeatures)
      ? fallback.productFeatures
      : Array.isArray(existing.productFeatures)
        ? existing.productFeatures
        : [],
    buyerPersonas: Array.isArray(fallback.buyerPersonas)
      ? fallback.buyerPersonas
      : Array.isArray(existing.buyerPersonas)
        ? existing.buyerPersonas
        : [],
    problemsSolved: Array.isArray(fallback.problemsSolved)
      ? fallback.problemsSolved
      : Array.isArray(existing.problemsSolved)
        ? existing.problemsSolved
        : [],
    differentiators: Array.isArray(fallback.differentiators)
      ? fallback.differentiators
      : Array.isArray(existing.differentiators)
        ? existing.differentiators
        : [],
    industriesServed: Array.isArray(fallback.industriesServed)
      ? fallback.industriesServed
      : Array.isArray(existing.industriesServed)
        ? existing.industriesServed
        : [],
    businessModel:
      fallback.businessModel !== undefined
        ? fallback.businessModel
        : existing.businessModel ?? null,
  };
}

function splitIntelligenceUpdates(data = {}) {
  const profileData = { ...data };
  const intelligenceUpdates = {};
  let hasIntelligenceUpdate = false;

  for (const key of INTELLIGENCE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(profileData, key)) {
      intelligenceUpdates[key] = profileData[key];
      hasIntelligenceUpdate = true;
      delete profileData[key];
    }
  }

  return { profileData, intelligenceUpdates, hasIntelligenceUpdate };
}

function serializeSourceSummary(sources = []) {
  return (sources || []).map((s) => ({
    sourceUrl: s.sourceUrl,
    title: s.title ?? null,
    contentExcerpt: s.contentExcerpt ?? s.excerpt ?? null,
    contentHash: s.contentHash,
    httpStatus: s.httpStatus ?? 200,
    fetchedAt: s.fetchedAt instanceof Date ? s.fetchedAt.toISOString() : (s.fetchedAt ?? null),
  }));
}

function buildProfileSnapshot(profile, { analysisMeta = null, sources = [], extra = {} } = {}) {
  const effectiveMeta = analysisMeta ?? profile.analysisMeta ?? null;
  const intelligence = extractIntelligence(effectiveMeta);
  const sourceSummary = serializeSourceSummary(sources);

  return {
    companyName: profile.companyName ?? null,
    websiteUrl: profile.websiteUrl ?? null,
    description: profile.description ?? null,
    productsServices: Array.isArray(profile.productsServices) ? profile.productsServices : [],
    productFeatures: intelligence.productFeatures,
    valueProposition: profile.valueProposition ?? null,
    problemsSolved: intelligence.problemsSolved,
    industriesServed: intelligence.industriesServed,
    targetCustomers: profile.targetCustomers ?? null,
    buyerPersonas: intelligence.buyerPersonas,
    targetGeography: profile.targetGeography ?? null,
    businessModel: intelligence.businessModel,
    differentiators: intelligence.differentiators,
    preferredLanguage: profile.preferredLanguage ?? "en",
    messagingTone: profile.messagingTone ?? null,
    companyContext: profile.companyContext ?? null,
    claims: Array.isArray(profile.claims) ? profile.claims : [],
    sources: sourceSummary,
    analysisMeta: effectiveMeta,
    ...extra,
  };
}

function normalizeClaimForSave(claim, existingClaimsByKey, actorUserId) {
  const nowIso = new Date().toISOString();
  const key = `${String(claim.field || "").toLowerCase()}::${String(claim.sourceUrl || "")}`;
  const prev = existingClaimsByKey.get(key) || null;

  // Require explicit userConfirmed === true intent and a matching stored claim.
  // Never trust client-submitted confirmedByUserId, confirmedAt, originalAiValue,
  // or originalAiSourceType; derive all attribution strictly from trusted DB state
  // and the authenticated server-side actor.
  const canConfirm = Boolean(prev) && claim.userConfirmed === true;
  const valueChanged = Boolean(prev) && prev.value !== claim.value;
  const keepExistingConfirmation =
    canConfirm && prev.userConfirmed === true && !valueChanged;

  const originalAiValue =
    prev?.originalAiValue ??
    (prev && prev.sourceType !== "USER_CONFIRMED" && valueChanged ? prev.value : null);
  const originalAiSourceType =
    prev?.originalAiSourceType ??
    (prev && prev.sourceType !== "USER_CONFIRMED" ? prev.sourceType : null);

  let nextSourceType;
  if (canConfirm) {
    nextSourceType = "USER_CONFIRMED";
  } else if (claim.sourceType === "USER_CONFIRMED") {
    nextSourceType = originalAiSourceType ?? "INFERRED";
  } else {
    nextSourceType = claim.sourceType;
  }

  return {
    field: prev?.field ?? claim.field,
    value: claim.value,
    sourceType: nextSourceType,
    confidence: prev?.confidence ?? claim.confidence ?? "MEDIUM",
    sourceUrl: prev ? (prev.sourceUrl ?? null) : (claim.sourceUrl ?? null),
    evidence: prev ? (prev.evidence ?? null) : (claim.evidence ?? null),
    flaggedUnsupported: canConfirm
      ? false
      : Boolean(prev?.flaggedUnsupported ?? claim.flaggedUnsupported ?? false),
    userConfirmed: canConfirm,
    confirmedAt: canConfirm
      ? (keepExistingConfirmation ? prev.confirmedAt : nowIso)
      : null,
    confirmedByUserId: canConfirm
      ? (keepExistingConfirmation ? prev.confirmedByUserId : actorUserId)
      : null,
    originalAiValue,
    originalAiSourceType,
  };
}

export async function upsertDraftFromAnalysis({
  organizationId,
  websiteUrl,
  generatedProfile,
  pages,
  analysisMeta,
  analysisJobId,
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.businessProfile.findUnique({
      where: { organizationId },
    });

    // Preserve approvedSnapshot — async analysis NEVER silently overwrites an approved profile!
    const nextVersion = existing ? existing.version + 1 : 1;

    // Never automatically treat AI-generated claims as user-confirmed
    const aiClaims = (generatedProfile.claims ?? []).map((claim) => ({
      ...claim,
      sourceType: claim.sourceType === "USER_CONFIRMED" ? "INFERRED" : claim.sourceType,
      confidence: claim.confidence ?? "MEDIUM",
      userConfirmed: false,
      confirmedAt: null,
      confirmedByUserId: null,
      originalAiValue: null,
      originalAiSourceType: null,
    }));

    const draftData = {
      companyName: generatedProfile.companyName ?? existing?.companyName ?? null,
      websiteUrl,
      description: generatedProfile.description ?? existing?.description ?? null,
      productsServices: generatedProfile.productsServices ?? [],
      valueProposition: generatedProfile.valueProposition ?? existing?.valueProposition ?? null,
      targetCustomers: generatedProfile.targetCustomers ?? existing?.targetCustomers ?? null,
      targetGeography: generatedProfile.targetGeography ?? existing?.targetGeography ?? null,
      preferredLanguage: generatedProfile.preferredLanguage ?? existing?.preferredLanguage ?? "en",
      messagingTone: generatedProfile.messagingTone ?? existing?.messagingTone ?? null,
      claims: aiClaims,
      status: "DRAFT",
      version: nextVersion,
      analysisMeta,
    };

    const profile = existing
      ? await tx.businessProfile.update({
          where: { id: existing.id },
          data: draftData,
        })
      : await tx.businessProfile.create({
          data: {
            organizationId,
            ...draftData,
          },
        });

    // Non-destructive upsert preserves historical source records from earlier analyses
    const now = new Date();
    const fetchedSourceSummaries = [];
    for (const p of pages || []) {
      const upsertedSource = await tx.businessProfileSource.upsert({
        where: {
          profileId_sourceUrl: {
            profileId: profile.id,
            sourceUrl: p.sourceUrl,
          },
        },
        update: {
          title: p.title,
          contentExcerpt: p.excerpt,
          contentHash: p.contentHash,
          httpStatus: p.httpStatus ?? 200,
          fetchedAt: now,
        },
        create: {
          organizationId,
          profileId: profile.id,
          sourceUrl: p.sourceUrl,
          title: p.title,
          contentExcerpt: p.excerpt,
          contentHash: p.contentHash,
          httpStatus: p.httpStatus ?? 200,
          fetchedAt: now,
        },
      });
      fetchedSourceSummaries.push(upsertedSource);
    }

    await tx.businessProfileVersion.create({
      data: {
        organizationId,
        profileId: profile.id,
        version: nextVersion,
        status: "DRAFT",
        snapshot: buildProfileSnapshot(profile, {
          analysisMeta,
          sources: fetchedSourceSummaries,
        }),
        createdByUserId: null,
      },
    });

    if (analysisJobId) {
      await tx.websiteAnalysisJob.update({
        where: { id: analysisJobId },
        data: { profileId: profile.id },
      });
    }

    return profile;
  });
}

export async function updateBusinessProfileFields({
  organizationId,
  data,
  actorUserId,
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.businessProfile.findUnique({
      where: { organizationId },
      include: {
        sources: { orderBy: { fetchedAt: "desc" } },
      },
    });

    const nextVersion = existing ? existing.version + 1 : 1;
    const { profileData, intelligenceUpdates, hasIntelligenceUpdate } =
      splitIntelligenceUpdates(data);

    // Merge edited intelligence fields into analysisMeta.intelligence without losing crawl/AI metadata
    let nextAnalysisMeta = existing?.analysisMeta && typeof existing.analysisMeta === "object"
      ? { ...existing.analysisMeta }
      : {};
    if (hasIntelligenceUpdate || !nextAnalysisMeta.intelligence) {
      nextAnalysisMeta.intelligence = extractIntelligence(
        nextAnalysisMeta,
        intelligenceUpdates
      );
    }

    // Preserve claim confidence, provenance, original AI evidence, and stamp user confirmation metadata
    if (Array.isArray(profileData.claims)) {
      const existingClaimsByKey = new Map();
      for (const prev of Array.isArray(existing?.claims) ? existing.claims : []) {
        const key = `${String(prev.field || "").toLowerCase()}::${String(prev.sourceUrl || "")}`;
        existingClaimsByKey.set(key, prev);
      }
      profileData.claims = profileData.claims.map((claim) =>
        normalizeClaimForSave(claim, existingClaimsByKey, actorUserId)
      );
    }

    const profile = existing
      ? await tx.businessProfile.update({
          where: { id: existing.id },
          data: {
            ...profileData,
            analysisMeta: nextAnalysisMeta,
            // Manual edits reset status to DRAFT until re-approved; approvedSnapshot stays intact!
            status: "DRAFT",
            version: nextVersion,
          },
        })
      : await tx.businessProfile.create({
          data: {
            organizationId,
            ...profileData,
            analysisMeta: nextAnalysisMeta,
            status: "DRAFT",
            version: nextVersion,
          },
        });

    await tx.businessProfileVersion.create({
      data: {
        organizationId,
        profileId: profile.id,
        version: nextVersion,
        status: "DRAFT",
        snapshot: buildProfileSnapshot(profile, {
          analysisMeta: nextAnalysisMeta,
          sources: existing?.sources ?? [],
        }),
        createdByUserId: actorUserId,
      },
    });

    return profile;
  });
}

export async function approveBusinessProfileTx({
  organizationId,
  actorUserId,
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.businessProfile.findUnique({
      where: { organizationId },
      include: {
        sources: { orderBy: { fetchedAt: "desc" } },
      },
    });
    if (!existing) return null;

    const nextVersion = existing.version + 1;
    const now = new Date();
    const snapshot = buildProfileSnapshot(existing, {
      analysisMeta: existing.analysisMeta,
      sources: existing.sources ?? [],
      extra: {
        approvedAt: now.toISOString(),
        approvedByUserId: actorUserId,
        version: nextVersion,
      },
    });

    await tx.businessProfile.update({
      where: { id: existing.id },
      data: {
        status: "APPROVED",
        version: nextVersion,
        approvedAt: now,
        approvedByUserId: actorUserId,
        approvedSnapshot: snapshot,
      },
    });

    await tx.businessProfileVersion.create({
      data: {
        organizationId,
        profileId: existing.id,
        version: nextVersion,
        status: "APPROVED",
        snapshot,
        createdByUserId: actorUserId,
      },
    });

    return tx.businessProfile.findUnique({
      where: { id: existing.id },
      include: {
        sources: { orderBy: { fetchedAt: "desc" } },
        versions: { orderBy: { version: "desc" }, take: 20 },
        approvedBy: { select: { id: true, email: true, name: true } },
      },
    });
  });
}
