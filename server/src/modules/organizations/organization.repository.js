import prisma from "../../config/prisma.js";

export async function findOrganizationById(id) {
  return prisma.organization.findUnique({
    where: { id },
    include: { settings: true },
  });
}

export async function findOrganizationBySlug(slug) {
  return prisma.organization.findUnique({
    where: { slug },
  });
}

export async function findOrganizationsForUser(userId) {
  const memberships = await prisma.membership.findMany({
    where: {
      userId,
      status: "ACTIVE",
      organization: {
        status: "ACTIVE",
      },
    },
    include: {
      organization: {
        include: { settings: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return memberships.map((m) => ({
    ...m.organization,
    role: m.role,
    membershipId: m.id,
  }));
}

export async function updateOrganizationById(organizationId, data) {
  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.timezone !== undefined) updateData.timezone = data.timezone;
  if (data.locale !== undefined) updateData.locale = data.locale;

  return prisma.organization.update({
    where: { id: organizationId },
    data: {
      ...updateData,
      ...(data.preferences !== undefined
        ? {
            settings: {
              upsert: {
                create: { preferences: data.preferences },
                update: { preferences: data.preferences },
              },
            },
          }
        : {}),
    },
    include: { settings: true },
  });
}
