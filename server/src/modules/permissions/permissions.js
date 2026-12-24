export const ROLES = Object.freeze({
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  MEMBER: "MEMBER",
});

export const ROLE_RANK = Object.freeze({
  MEMBER: 1,
  MANAGER: 2,
  ADMIN: 3,
  OWNER: 4,
});

export const PERMISSIONS = Object.freeze({
  ORG_READ: "org:read",
  ORG_UPDATE: "org:update",
  ORG_DELETE: "org:delete",
  MEMBERS_READ: "members:read",
  MEMBERS_UPDATE_ROLE: "members:update_role",
  MEMBERS_REMOVE: "members:remove",
  INVITATIONS_READ: "invitations:read",
  INVITATIONS_CREATE: "invitations:create",
  INVITATIONS_REVOKE: "invitations:revoke",
  AUDIT_READ: "audit:read",
  WORKSPACE_MANAGE: "workspace:manage",
});

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.OWNER]: new Set(Object.values(PERMISSIONS)),
  [ROLES.ADMIN]: new Set([
    PERMISSIONS.ORG_READ,
    PERMISSIONS.ORG_UPDATE,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.MEMBERS_UPDATE_ROLE,
    PERMISSIONS.MEMBERS_REMOVE,
    PERMISSIONS.INVITATIONS_READ,
    PERMISSIONS.INVITATIONS_CREATE,
    PERMISSIONS.INVITATIONS_REVOKE,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.WORKSPACE_MANAGE,
  ]),
  [ROLES.MANAGER]: new Set([
    PERMISSIONS.ORG_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.INVITATIONS_READ,
    PERMISSIONS.INVITATIONS_CREATE,
    PERMISSIONS.WORKSPACE_MANAGE,
  ]),
  [ROLES.MEMBER]: new Set([
    PERMISSIONS.ORG_READ,
    PERMISSIONS.MEMBERS_READ,
  ]),
});

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  return perms.has(permission);
}

export function canAssignRole(actorRole, targetRole, currentTargetRole = null) {
  if (!ROLE_RANK[actorRole] || !ROLE_RANK[targetRole]) {
    return false;
  }

  // Only OWNER can assign or modify an OWNER membership
  if (targetRole === ROLES.OWNER || currentTargetRole === ROLES.OWNER) {
    return actorRole === ROLES.OWNER;
  }

  if (actorRole === ROLES.OWNER) {
    return true;
  }

  if (actorRole === ROLES.ADMIN) {
    return targetRole === ROLES.ADMIN || targetRole === ROLES.MANAGER || targetRole === ROLES.MEMBER;
  }

  if (actorRole === ROLES.MANAGER) {
    // Managers can only invite standard MEMBERs
    return currentTargetRole === null && targetRole === ROLES.MEMBER;
  }

  return false;
}

export function canRemoveMember(actorRole, targetRole) {
  if (!ROLE_RANK[actorRole] || !ROLE_RANK[targetRole]) {
    return false;
  }

  if (targetRole === ROLES.OWNER) {
    return false;
  }

  if (actorRole === ROLES.OWNER) {
    return true;
  }

  if (actorRole === ROLES.ADMIN) {
    return targetRole !== ROLES.OWNER;
  }

  return false;
}

export function getPermissionsForRole(role) {
  return Array.from(ROLE_PERMISSIONS[role] ?? []);
}
