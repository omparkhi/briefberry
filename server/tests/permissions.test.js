import { describe, it, expect } from "vitest";
import {
  ROLES,
  PERMISSIONS,
  hasPermission,
  canAssignRole,
  canRemoveMember,
} from "../src/modules/permissions/permissions.js";
import { scopeWhere, assertTenantMatch } from "../src/modules/permissions/tenantScope.js";

describe("RBAC Permission Matrix & Tenant Scope Helpers", () => {
  it("grants OWNER full permissions", () => {
    for (const perm of Object.values(PERMISSIONS)) {
      expect(hasPermission(ROLES.OWNER, perm)).toBe(true);
    }
  });

  it("prevents ADMIN from deleting org", () => {
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.ORG_UPDATE)).toBe(true);
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.AUDIT_READ)).toBe(true);
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.ORG_DELETE)).toBe(false);
  });

  it("restricts MANAGER and MEMBER appropriately", () => {
    expect(hasPermission(ROLES.MANAGER, PERMISSIONS.INVITATIONS_CREATE)).toBe(true);
    expect(hasPermission(ROLES.MANAGER, PERMISSIONS.MEMBERS_UPDATE_ROLE)).toBe(false);
    expect(hasPermission(ROLES.MANAGER, PERMISSIONS.AUDIT_READ)).toBe(false);

    expect(hasPermission(ROLES.MEMBER, PERMISSIONS.ORG_READ)).toBe(true);
    expect(hasPermission(ROLES.MEMBER, PERMISSIONS.INVITATIONS_CREATE)).toBe(false);
    expect(hasPermission(ROLES.MEMBER, PERMISSIONS.ORG_UPDATE)).toBe(false);
  });

  it("prevents privilege escalation on role assignment", () => {
    expect(canAssignRole(ROLES.ADMIN, ROLES.OWNER, ROLES.MEMBER)).toBe(false);
    expect(canAssignRole(ROLES.ADMIN, ROLES.MEMBER, ROLES.OWNER)).toBe(false);
    expect(canAssignRole(ROLES.MANAGER, ROLES.ADMIN, null)).toBe(false);
    expect(canAssignRole(ROLES.MANAGER, ROLES.MEMBER, null)).toBe(true);
    expect(canAssignRole(ROLES.OWNER, ROLES.ADMIN, ROLES.MEMBER)).toBe(true);
  });

  it("prevents non-owners or admins from removing OWNER", () => {
    expect(canRemoveMember(ROLES.ADMIN, ROLES.OWNER)).toBe(false);
    expect(canRemoveMember(ROLES.OWNER, ROLES.OWNER)).toBe(false);
    expect(canRemoveMember(ROLES.ADMIN, ROLES.MEMBER)).toBe(true);
    expect(canRemoveMember(ROLES.MANAGER, ROLES.MEMBER)).toBe(false);
  });

  it("enforces organizationId override in scopeWhere and assertTenantMatch", () => {
    const scope = { organizationId: "org-a" };
    const scoped = scopeWhere(scope, { id: "lead-1", organizationId: "org-b" });
    expect(scoped.organizationId).toBe("org-a");
    expect(scoped.id).toBe("lead-1");

    expect(() => assertTenantMatch({ id: "lead-1", organizationId: "org-b" }, scope)).toThrow(
      /Access denied/
    );
    expect(assertTenantMatch({ id: "lead-1", organizationId: "org-a" }, scope).id).toBe("lead-1");
  });
});
