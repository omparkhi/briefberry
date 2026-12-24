import prisma from "../../config/prisma.js";

export async function createInvitationRecord(data, tx = prisma) {
  return tx.invitation.create({
    data: {
      organizationId: data.organizationId,
      email: data.email,
      role: data.role,
      tokenHash: data.tokenHash,
      invitedByUserId: data.invitedByUserId,
      expiresAt: data.expiresAt,
      status: "PENDING",
    },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      createdAt: true,
      invitedBy: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

export async function listInvitationsByOrganization(organizationId) {
  return prisma.invitation.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      acceptedAt: true,
      revokedAt: true,
      createdAt: true,
      invitedBy: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

export async function findInvitationByIdScoped(invitationId, organizationId) {
  return prisma.invitation.findFirst({
    where: {
      id: invitationId,
      organizationId,
    },
  });
}

export async function findPendingInvitationByTokenHash(tokenHash, tx = prisma) {
  return tx.invitation.findUnique({
    where: { tokenHash },
    include: {
      organization: true,
    },
  });
}

export async function markInvitationStatus(id, status, extra = {}, tx = prisma) {
  return tx.invitation.update({
    where: { id },
    data: {
      status,
      ...extra,
    },
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      status: true,
      expiresAt: true,
      acceptedAt: true,
      revokedAt: true,
    },
  });
}
