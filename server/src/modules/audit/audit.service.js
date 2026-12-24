import logger from "../../config/logger.js";
import { createAuditLog, listAuditLogsByOrganization } from "./audit.repository.js";

const auditLogger = logger.child({ component: "audit" });

export async function recordAuditEvent(
  {
    organizationId = null,
    actorUserId = null,
    action,
    resourceType,
    resourceId = null,
    requestId = null,
    ipAddress = null,
    metadata = {},
  },
  tx
) {
  try {
    return await createAuditLog(
      {
        organizationId,
        actorUserId,
        action,
        resourceType,
        resourceId,
        requestId,
        ipAddress,
        metadata,
      },
      tx
    );
  } catch (err) {
    // Do not crash the primary request if non-transactional audit logging fails
    if (tx) {
      throw err;
    }
    auditLogger.error(
      {
        action,
        resourceType,
        resourceId,
        organizationId,
        requestId,
        error: err.message,
      },
      "Failed to persist audit event"
    );
    return null;
  }
}

export async function getOrganizationAuditLogs({ organizationId, limit, offset }) {
  return listAuditLogsByOrganization({ organizationId, limit, offset });
}
