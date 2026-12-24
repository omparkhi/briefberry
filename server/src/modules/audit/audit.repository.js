import prisma from "../../config/prisma.js";

export async function createAuditLog(data, tx = prisma) {
  return tx.auditLog.create({
    data: {
      organizationId: data.organizationId ?? null,
      actorUserId: data.actorUserId ?? null,
      action: data.action,
      resourceType: data.resourceType,
      resourceId: data.resourceId ?? null,
      requestId: data.requestId ?? null,
      ipAddress: data.ipAddress ?? null,
      metadata: data.metadata ?? {},
    },
  });
}

export async function listAuditLogsByOrganization({
  organizationId,
  limit = 50,
  offset = 0,
}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: safeLimit,
      skip: safeOffset,
      include: {
        actor: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    }),
    prisma.auditLog.count({
      where: { organizationId },
    }),
  ]);

  return { items, total, limit: safeLimit, offset: safeOffset };
}
