import { AppError } from "../../middleware/errorHandler.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import { getApprovedBusinessContext } from "../business-profile/businessProfile.service.js";
import { generateIcpSuggestions } from "../ai/icpSuggestion.ai.js";
import {
  createIcpWithInitialVersion,
  listIcpsByOrg,
  findIcpByIdScoped,
  updateIcpWithNewVersion,
  activateIcpVersion,
  archiveIcp,
  listIcpVersionsScoped,
  findIcpVersionByIdScoped,
} from "./icp.repository.js";

function mapPrismaError(err) {
  if (err?.code === "P2002") {
    return new AppError(
      "An ICP profile with this name already exists in this organization",
      409,
      "ICP_NAME_CONFLICT"
    );
  }
  if (err?.code === "P2003") {
    return new AppError(
      "Invalid ICP version or organization reference",
      400,
      "INVALID_ICP_REFERENCE"
    );
  }
  return err;
}

export async function createIcp({
  organizationId,
  data,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  try {
    const { icp, version } = await createIcpWithInitialVersion({
      organizationId,
      data,
      actorUserId,
    });

    await recordAuditEvent({
      organizationId,
      actorUserId,
      action: "icp.created",
      resourceType: "icp_profile",
      resourceId: icp.id,
      requestId,
      ipAddress,
      metadata: {
        name: icp.name,
        versionId: version.id,
        version: version.version,
      },
    });

    return { icp, version };
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function listIcps({ organizationId, status, page, limit }) {
  return listIcpsByOrg({ organizationId, status, page, limit });
}

export async function getIcp({ id, organizationId }) {
  const icp = await findIcpByIdScoped({ id, organizationId });
  if (!icp) {
    throw new AppError("ICP profile not found", 404, "ICP_NOT_FOUND");
  }
  return icp;
}

export async function updateIcp({
  id,
  organizationId,
  data,
  changeNote = null,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  try {
    const result = await updateIcpWithNewVersion({
      id,
      organizationId,
      data,
      changeNote,
      actorUserId,
    });

    if (result.notFound) {
      throw new AppError("ICP profile not found", 404, "ICP_NOT_FOUND");
    }
    if (result.archived) {
      throw new AppError(
        "Archived ICP profiles cannot be edited",
        409,
        "ICP_ARCHIVED"
      );
    }

    if (!result.unchanged && result.version) {
      await recordAuditEvent({
        organizationId,
        actorUserId,
        action: "icp.updated",
        resourceType: "icp_profile",
        resourceId: result.icp.id,
        requestId,
        ipAddress,
        metadata: {
          versionId: result.version.id,
          version: result.version.version,
          updatedFields: Object.keys(data),
        },
      });
    }

    return result;
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function activateIcp({
  id,
  versionId,
  organizationId,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  try {
    const result = await activateIcpVersion({
      id,
      versionId,
      organizationId,
      actorUserId,
    });

    if (result.notFound) {
      throw new AppError("ICP profile not found", 404, "ICP_NOT_FOUND");
    }
    if (result.archived) {
      throw new AppError(
        "Archived ICP profiles cannot be activated",
        409,
        "ICP_ARCHIVED"
      );
    }
    if (result.invalidVersion) {
      throw new AppError(
        "Specified ICP version does not belong to this ICP profile",
        404,
        "ICP_VERSION_NOT_FOUND"
      );
    }

    await recordAuditEvent({
      organizationId,
      actorUserId,
      action: "icp.activated",
      resourceType: "icp_profile",
      resourceId: result.icp.id,
      requestId,
      ipAddress,
      metadata: {
        activeVersionId: result.version.id,
        version: result.version.version,
      },
    });

    return result;
  } catch (err) {
    throw mapPrismaError(err);
  }
}

export async function archiveIcpProfile({
  id,
  organizationId,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  const result = await archiveIcp({ id, organizationId });
  if (result.notFound) {
    throw new AppError("ICP profile not found", 404, "ICP_NOT_FOUND");
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "icp.archived",
    resourceType: "icp_profile",
    resourceId: result.icp.id,
    requestId,
    ipAddress,
    metadata: {
      previousActiveVersionId: result.previousActiveVersionId ?? null,
    },
  });

  return result.icp;
}

export async function listIcpVersions({
  icpProfileId,
  organizationId,
  page,
  limit,
}) {
  const result = await listIcpVersionsScoped({
    icpProfileId,
    organizationId,
    page,
    limit,
  });
  if (!result) {
    throw new AppError("ICP profile not found", 404, "ICP_NOT_FOUND");
  }
  return result;
}

export async function getIcpVersion({
  icpProfileId,
  versionId,
  organizationId,
}) {
  const version = await findIcpVersionByIdScoped({
    icpProfileId,
    versionId,
    organizationId,
  });
  if (!version) {
    throw new AppError("ICP version not found", 404, "ICP_VERSION_NOT_FOUND");
  }
  return version;
}

export async function suggestIcpsForOrganization({
  organizationId,
  actorUserId,
  maxSuggestions = 4,
  requestId = null,
  ipAddress = null,
  generateFn = generateIcpSuggestions,
}) {
  // Retrieve complete approved M02 context — rejects with 409 if not approved; never re-crawls!
  const approvedContext = await getApprovedBusinessContext(organizationId);

  const { suggestions, meta: aiMeta } = await generateFn({
    approvedContext,
    maxSuggestions,
  });

  // Load existing ICP names in this org so retries never overwrite or duplicate existing ICPs
  const existing = await listIcpsByOrg({
    organizationId,
    page: 1,
    limit: 100,
  });
  const existingNames = new Set(
    (existing.items || []).map((item) => String(item.name || "").trim().toLowerCase())
  );

  const created = [];
  const skippedDuplicates = [];

  for (const s of suggestions) {
    const nameKey = s.name.trim().toLowerCase();
    if (existingNames.has(nameKey)) {
      skippedDuplicates.push(s.name);
      continue;
    }

    try {
      const result = await createIcpWithInitialVersion({
        organizationId,
        actorUserId,
        data: {
          name: s.name,
          description: s.description,
          origin: "AI_SUGGESTED",
          industries: s.industries,
          geographies: s.geographies,
          companySizes: s.companySizes,
          jobTitles: s.jobTitles,
          departments: s.departments,
          seniorities: s.seniorities,
          keywords: s.keywords,
          exclusions: s.exclusions,
          signals: s.signals,
          evidence: s.evidence,
          metadata: {
            rationale: s.rationale,
            confidence: s.confidence,
            assumptions: s.assumptions,
            limitations: s.limitations,
            aiMeta,
          },
          changeNote: "Initial AI-suggested draft",
        },
      });
      existingNames.add(nameKey);
      created.push({
        id: result.icp.id,
        name: result.icp.name,
        status: result.icp.status,
        origin: result.icp.origin,
        versionId: result.version.id,
        version: result.version.version,
        suggestion: s,
      });
    } catch (err) {
      if (err?.code === "P2002") {
        skippedDuplicates.push(s.name);
        continue;
      }
      throw mapPrismaError(err);
    }
  }

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "icp.ai_suggested",
    resourceType: "icp_profile",
    resourceId: created[0]?.id ?? null,
    requestId,
    ipAddress,
    metadata: {
      createdCount: created.length,
      skippedDuplicatesCount: skippedDuplicates.length,
      provider: aiMeta.provider,
      model: aiMeta.model,
      promptVersion: aiMeta.promptVersion,
      usage: aiMeta.usage ?? null,
      latencyMs: aiMeta.latencyMs ?? null,
    },
  });

  return {
    created,
    skippedDuplicates,
    aiMeta,
  };
}
