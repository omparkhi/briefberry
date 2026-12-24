import prisma from "../../config/prisma.js";

export async function listMembersByOrganization(organizationId) {
  return prisma.membership.findMany({
    where: {
      organizationId,
      status: "ACTIVE",
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          createdAt: true,
        },
      },
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
}

export async function findMembershipByIdScoped(membershipId, organizationId) {
  return prisma.membership.findFirst({
    where: {
      id: membershipId,
      organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

export async function updateMembershipRoleScoped(membershipId, organizationId, role, tx = prisma) {
  const existing = await tx.membership.findFirst({
    where: { id: membershipId, organizationId, status: "ACTIVE" },
  });
  if (!existing) return null;

  return tx.membership.update({
    where: { id: existing.id },
    data: { role },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });
}

export async function removeMembershipScoped(membershipId, organizationId, tx = prisma) {
  const existing = await tx.membership.findFirst({
    where: { id: membershipId, organizationId, status: "ACTIVE" },
  });
  if (!existing) return null;

  return tx.membership.update({
    where: { id: existing.id },
    data: { status: "REMOVED" },
  });
}
