import prisma from "../../config/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";
import { canAssignRole, canRemoveMember, ROLES } from "../permissions/permissions.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import {
  listMembersByOrganization,
  findMembershipByIdScoped,
  updateMembershipRoleScoped,
  removeMembershipScoped,
} from "./membership.repository.js";

export async function listOrganizationMembers(organizationId) {
  return listMembersByOrganization(organizationId);
}

export async function changeMemberRole({
  organizationId,
  membershipId,
  newRole,
  actorUserId,
  actorRole,
  requestId = null,
  ipAddress = null,
}) {
  const target = await findMembershipByIdScoped(membershipId, organizationId);
  if (!target || target.status !== "ACTIVE") {
    throw new AppError("Membership not found in this organization", 404, "MEMBERSHIP_NOT_FOUND");
  }

  if (target.userId === actorUserId && newRole !== actorRole) {
    throw new AppError("You cannot modify your own role", 400, "SELF_ROLE_CHANGE_FORBIDDEN");
  }

  if (!canAssignRole(actorRole, newRole, target.role)) {
    await recordAuditEvent({
      organizationId,
      actorUserId,
      action: "permission.role_change_denied",
      resourceType: "membership",
      resourceId: membershipId,
      requestId,
      ipAddress,
      metadata: { actorRole, currentRole: target.role, attemptedRole: newRole },
    });
    throw new AppError("Insufficient permissions to assign this role", 403, "ROLE_ESCALATION_DENIED");
  }

  // Ensure an organization always retains at least one OWNER
  if (target.role === ROLES.OWNER && newRole !== ROLES.OWNER) {
    const ownerCount = await prisma.membership.count({
      where: { organizationId, role: ROLES.OWNER, status: "ACTIVE" },
    });
    if (ownerCount <= 1) {
      throw new AppError(
        "Cannot demote the last owner of the organization",
        400,
        "LAST_OWNER_PROTECTED"
      );
    }
  }

  const updated = await updateMembershipRoleScoped(membershipId, organizationId, newRole);

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "membership.role_updated",
    resourceType: "membership",
    resourceId: membershipId,
    requestId,
    ipAddress,
    metadata: {
      targetUserId: target.userId,
      previousRole: target.role,
      newRole,
    },
  });

  return updated;
}

export async function removeOrganizationMember({
  organizationId,
  membershipId,
  actorUserId,
  actorRole,
  requestId = null,
  ipAddress = null,
}) {
  const target = await findMembershipByIdScoped(membershipId, organizationId);
  if (!target || target.status !== "ACTIVE") {
    throw new AppError("Membership not found in this organization", 404, "MEMBERSHIP_NOT_FOUND");
  }

  if (!canRemoveMember(actorRole, target.role)) {
    throw new AppError("Insufficient permissions to remove this member", 403, "FORBIDDEN");
  }

  if (target.userId === actorUserId) {
    throw new AppError("Use leave organization flow to remove yourself", 400, "SELF_REMOVE_FORBIDDEN");
  }

  const removed = await removeMembershipScoped(membershipId, organizationId);

  await recordAuditEvent({
    organizationId,
    actorUserId,
    action: "membership.removed",
    resourceType: "membership",
    resourceId: membershipId,
    requestId,
    ipAddress,
    metadata: {
      targetUserId: target.userId,
      targetRole: target.role,
    },
  });

  return removed;
}
