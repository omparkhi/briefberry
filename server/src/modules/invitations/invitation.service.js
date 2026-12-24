import prisma from "../../config/prisma.js";
import env from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import { normalizeEmail } from "../users/user.repository.js";
import { generateOpaqueToken, hashToken } from "../auth/token.util.js";
import { canAssignRole } from "../permissions/permissions.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import {
  createInvitationRecord,
  listInvitationsByOrganization,
  findInvitationByIdScoped,
  findPendingInvitationByTokenHash,
  markInvitationStatus,
} from "./invitation.repository.js";

export async function createInvitation({
  organizationId,
  email,
  role,
  actorUserId,
  actorRole,
  requestId = null,
  ipAddress = null,
}) {
  if (!canAssignRole(actorRole, role, null)) {
    throw new AppError("Insufficient permissions to invite this role", 403, "ROLE_ESCALATION_DENIED");
  }

  const normalizedEmail = normalizeEmail(email);

  // Prevent inviting someone who is already an active member
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    const existingMembership = await prisma.membership.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: existingUser.id,
        },
      },
    });
    if (existingMembership && existingMembership.status === "ACTIVE") {
      throw new AppError(
        "User is already an active member of this organization",
        409,
        "ALREADY_MEMBER"
      );
    }
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const invitation = await prisma.$transaction(async (tx) => {
    const created = await createInvitationRecord(
      {
        organizationId,
        email: normalizedEmail,
        role,
        tokenHash,
        invitedByUserId: actorUserId,
        expiresAt,
      },
      tx
    );

    await recordAuditEvent(
      {
        organizationId,
        actorUserId,
        action: "invitation.created",
        resourceType: "invitation",
        resourceId: created.id,
        requestId,
        ipAddress,
        metadata: { email: normalizedEmail, role },
      },
      tx
    );

    return created;
  });

  return {
    invitation,
    // Returned once on creation so the inviter can share the link (or email service in later sprint)
    inviteToken: rawToken,
    inviteUrl: `${env.APP_URL}/accept-invite?token=${rawToken}`,
  };
}

export async function listOrganizationInvitations(organizationId) {
  return listInvitationsByOrganization(organizationId);
}

export async function revokeInvitation({
  organizationId,
  invitationId,
  actorUserId,
  requestId = null,
  ipAddress = null,
}) {
  const existing = await findInvitationByIdScoped(invitationId, organizationId);
  if (!existing) {
    throw new AppError("Invitation not found in this organization", 404, "INVITATION_NOT_FOUND");
  }

  if (existing.status !== "PENDING") {
    throw new AppError(
      `Cannot revoke invitation with status ${existing.status}`,
      400,
      "INVITATION_NOT_PENDING"
    );
  }

  const revoked = await prisma.$transaction(async (tx) => {
    const updated = await markInvitationStatus(
      existing.id,
      "REVOKED",
      { revokedAt: new Date() },
      tx
    );

    await recordAuditEvent(
      {
        organizationId,
        actorUserId,
        action: "invitation.revoked",
        resourceType: "invitation",
        resourceId: existing.id,
        requestId,
        ipAddress,
        metadata: { email: existing.email },
      },
      tx
    );

    return updated;
  });

  return revoked;
}

export async function acceptInvitation({
  token,
  user,
  requestId = null,
  ipAddress = null,
}) {
  const tokenHash = hashToken(token);
  const invitation = await findPendingInvitationByTokenHash(tokenHash);

  if (!invitation) {
    throw new AppError("Invalid invitation token", 404, "INVITATION_INVALID");
  }

  if (invitation.status === "REVOKED") {
    throw new AppError("This invitation has been revoked", 400, "INVITATION_REVOKED");
  }

  if (invitation.status === "ACCEPTED") {
    throw new AppError("This invitation has already been accepted", 400, "INVITATION_ALREADY_ACCEPTED");
  }

  if (invitation.expiresAt <= new Date()) {
    await markInvitationStatus(invitation.id, "EXPIRED");
    throw new AppError("This invitation has expired", 400, "INVITATION_EXPIRED");
  }

  if (normalizeEmail(user.email) !== normalizeEmail(invitation.email)) {
    throw new AppError(
      "This invitation was issued for a different email address",
      403,
      "INVITATION_EMAIL_MISMATCH"
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const membership = await tx.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: invitation.organizationId,
          userId: user.id,
        },
      },
      create: {
        organizationId: invitation.organizationId,
        userId: user.id,
        role: invitation.role,
        status: "ACTIVE",
      },
      update: {
        role: invitation.role,
        status: "ACTIVE",
      },
    });

    const updatedInvitation = await markInvitationStatus(
      invitation.id,
      "ACCEPTED",
      { acceptedAt: new Date() },
      tx
    );

    await recordAuditEvent(
      {
        organizationId: invitation.organizationId,
        actorUserId: user.id,
        action: "invitation.accepted",
        resourceType: "invitation",
        resourceId: invitation.id,
        requestId,
        ipAddress,
        metadata: { role: invitation.role, membershipId: membership.id },
      },
      tx
    );

    return { membership, invitation: updatedInvitation, organization: invitation.organization };
  });

  return result;
}
