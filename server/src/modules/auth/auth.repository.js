import prisma from "../../config/prisma.js";

export async function createRefreshToken(data, tx = prisma) {
  return tx.refreshToken.create({
    data: {
      userId: data.userId,
      tokenHash: data.tokenHash,
      familyId: data.familyId,
      expiresAt: data.expiresAt,
      userAgent: data.userAgent ?? null,
      ipAddress: data.ipAddress ?? null,
    },
  });
}

export async function findRefreshTokenByHash(tokenHash, tx = prisma) {
  return tx.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });
}

export async function revokeRefreshTokenById(id, replacedByTokenId = null, tx = prisma) {
  return tx.refreshToken.update({
    where: { id },
    data: {
      revokedAt: new Date(),
      replacedByTokenId,
    },
  });
}

export async function revokeRefreshTokenFamily(familyId, tx = prisma) {
  return tx.refreshToken.updateMany({
    where: {
      familyId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function revokeAllUserRefreshTokens(userId, tx = prisma) {
  return tx.refreshToken.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function createPasswordResetToken(data, tx = prisma) {
  return tx.passwordResetToken.create({
    data: {
      userId: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
    },
  });
}

export async function findPasswordResetTokenByHash(tokenHash, tx = prisma) {
  return tx.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
        },
      },
    },
  });
}

export async function markPasswordResetTokenUsed(id, tx = prisma) {
  return tx.passwordResetToken.update({
    where: { id },
    data: { usedAt: new Date() },
  });
}

export async function invalidateUserPasswordResetTokens(userId, tx = prisma) {
  return tx.passwordResetToken.updateMany({
    where: {
      userId,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });
}
