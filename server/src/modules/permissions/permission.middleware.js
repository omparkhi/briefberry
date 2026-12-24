import prisma from "../../config/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import { hasPermission } from "./permissions.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveOrganizationId(req) {
  return (
    req.params?.organizationId ||
    req.params?.orgId ||
    req.get("x-organization-id") ||
    null
  );
}

/**
 * Verifies that the authenticated user is an ACTIVE member of the target organization.
 * Records an audit event on cross-tenant / unauthorized access attempts.
 */
export async function requireOrganizationMembership(req, _res, next) {
  try {
    if (!req.user?.id) {
      return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
    }

    const organizationId = resolveOrganizationId(req);
    if (!organizationId || !UUID_REGEX.test(organizationId)) {
      return next(new AppError("Valid organization ID is required", 400, "INVALID_ORGANIZATION_ID"));
    }

    const membership = await prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: req.user.id,
        },
      },
      include: {
        organization: {
          include: {
            settings: true,
          },
        },
      },
    });

    if (!membership || membership.status !== "ACTIVE") {
      await recordAuditEvent({
        organizationId: membership ? organizationId : null,
        actorUserId: req.user.id,
        action: "tenant.access_denied",
        resourceType: "organization",
        resourceId: organizationId,
        requestId: req.id,
        ipAddress: req.ip,
        metadata: {
          method: req.method,
          path: req.originalUrl?.split("?")[0] ?? req.path,
          reason: membership ? "membership_removed" : "not_a_member",
        },
      });

      return next(
        new AppError("You do not have access to this organization", 403, "TENANT_ACCESS_DENIED")
      );
    }

    if (membership.organization.status !== "ACTIVE") {
      return next(new AppError("Organization is suspended", 403, "ORGANIZATION_SUSPENDED"));
    }

    req.membership = membership;
    req.organization = membership.organization;
    req.tenantScope = Object.freeze({ organizationId: membership.organizationId });

    return next();
  } catch (err) {
    return next(err);
  }
}

export function requirePermission(permission) {
  return async (req, _res, next) => {
    if (!req.membership) {
      return next(
        new AppError("Organization membership context missing", 500, "MEMBERSHIP_CONTEXT_MISSING")
      );
    }

    if (!hasPermission(req.membership.role, permission)) {
      await recordAuditEvent({
        organizationId: req.membership.organizationId,
        actorUserId: req.user?.id ?? null,
        action: "permission.denied",
        resourceType: "organization",
        resourceId: req.membership.organizationId,
        requestId: req.id,
        ipAddress: req.ip,
        metadata: {
          requiredPermission: permission,
          role: req.membership.role,
          method: req.method,
          path: req.originalUrl?.split("?")[0] ?? req.path,
        },
      });

      return next(
        new AppError("You do not have permission to perform this action", 403, "FORBIDDEN")
      );
    }

    return next();
  };
}
