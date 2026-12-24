import { AppError } from "../../middleware/errorHandler.js";

/**
 * Enforce organization scoping on every tenant-owned Prisma `where` clause.
 * Prevents accidental cross-tenant queries by overriding any untrusted organizationId.
 */
export function scopeWhere(tenantScope, where = {}) {
  if (!tenantScope?.organizationId) {
    throw new AppError("Tenant context is missing", 500, "TENANT_CONTEXT_MISSING");
  }
  return {
    ...where,
    organizationId: tenantScope.organizationId,
  };
}

/**
 * Enforce organization ownership on create/update payloads.
 */
export function scopeData(tenantScope, data = {}) {
  if (!tenantScope?.organizationId) {
    throw new AppError("Tenant context is missing", 500, "TENANT_CONTEXT_MISSING");
  }
  return {
    ...data,
    organizationId: tenantScope.organizationId,
  };
}

/**
 * Assert that a fetched record belongs to the authenticated tenant.
 */
export function assertTenantMatch(record, tenantScope) {
  if (!tenantScope?.organizationId) {
    throw new AppError("Tenant context is missing", 500, "TENANT_CONTEXT_MISSING");
  }
  if (!record || record.organizationId !== tenantScope.organizationId) {
    throw new AppError("Access denied to requested resource", 403, "TENANT_ACCESS_DENIED");
  }
  return record;
}
