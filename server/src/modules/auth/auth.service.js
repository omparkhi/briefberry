import crypto from "node:crypto";
import prisma from "../../config/prisma.js";
import env from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import { hashPassword, verifyPassword } from "../users/password.service.js";
import {
  normalizeEmail,
  serializeUser,
  findUserByEmailWithPassword,
  findUserByEmail,
  updateUserPassword,
  PUBLIC_USER_SELECT,
} from "../users/user.repository.js";
import { recordAuditEvent } from "../audit/audit.service.js";
import {
  generateOpaqueToken,
  hashToken,
  signAccessToken,
} from "./token.util.js";
import {
  createRefreshToken,
  findRefreshTokenByHash,
  revokeRefreshTokenById,
  revokeRefreshTokenFamily,
  revokeAllUserRefreshTokens,
  createPasswordResetToken,
  findPasswordResetTokenByHash,
  markPasswordResetTokenUsed,
  invalidateUserPasswordResetTokens,
} from "./auth.repository.js";

function generateSlug(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "workspace"}-${suffix}`;
}

async function issueSessionTokens(user, { familyId = null, userAgent = null, ipAddress = null } = {}, tx = prisma) {
  const rawRefreshToken = generateOpaqueToken(32);
  const refreshTokenHash = hashToken(rawRefreshToken);
  const tokenFamilyId = familyId || crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

  const stored = await createRefreshToken(
    {
      userId: user.id,
      tokenHash: refreshTokenHash,
      familyId: tokenFamilyId,
      expiresAt,
      userAgent,
      ipAddress,
    },
    tx
  );

  const accessToken = signAccessToken(user);

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    refreshTokenRecord: stored,
  };
}

export async function registerUser({
  email,
  password,
  name,
  organizationName,
  requestId = null,
  ipAddress = null,
  userAgent = null,
}) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new AppError("An account with this email already exists", 409, "EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await hashPassword(password);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        name: name ? name.trim() : null,
      },
      select: PUBLIC_USER_SELECT,
    });

    let organization = null;
    if (organizationName) {
      organization = await tx.organization.create({
        data: {
          name: organizationName.trim(),
          slug: generateSlug(organizationName.trim()),
          settings: { create: {} },
          memberships: {
            create: {
              userId: user.id,
              role: "OWNER",
              status: "ACTIVE",
            },
          },
        },
      });
    }

    const tokens = await issueSessionTokens(user, { userAgent, ipAddress }, tx);

    await recordAuditEvent(
      {
        organizationId: organization?.id ?? null,
        actorUserId: user.id,
        action: "auth.registered",
        resourceType: "user",
        resourceId: user.id,
        requestId,
        ipAddress,
        metadata: { hasInitialOrganization: Boolean(organization) },
      },
      tx
    );

    return { user, organization, tokens };
  });

  return {
    user: serializeUser(result.user),
    organization: result.organization,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
  };
}

export async function loginUser({
  email,
  password,
  requestId = null,
  ipAddress = null,
  userAgent = null,
}) {
  const userWithPassword = await findUserByEmailWithPassword(email);

  if (!userWithPassword) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  if (userWithPassword.status !== "ACTIVE") {
    throw new AppError("Account is suspended", 403, "ACCOUNT_SUSPENDED");
  }

  const isValid = await verifyPassword(password, userWithPassword.passwordHash);
  if (!isValid) {
    await recordAuditEvent({
      actorUserId: userWithPassword.id,
      action: "auth.login_failed",
      resourceType: "user",
      resourceId: userWithPassword.id,
      requestId,
      ipAddress,
      metadata: { reason: "invalid_password" },
    });
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }

  const safeUser = serializeUser(userWithPassword);
  const tokens = await issueSessionTokens(safeUser, { userAgent, ipAddress });

  await recordAuditEvent({
    actorUserId: safeUser.id,
    action: "auth.logged_in",
    resourceType: "user",
    resourceId: safeUser.id,
    requestId,
    ipAddress,
  });

  return {
    user: safeUser,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function refreshSession({
  rawRefreshToken,
  requestId = null,
  ipAddress = null,
  userAgent = null,
}) {
  if (!rawRefreshToken) {
    throw new AppError("Refresh token is missing", 401, "REFRESH_TOKEN_MISSING");
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existing = await findRefreshTokenByHash(tokenHash);

  if (!existing) {
    throw new AppError("Invalid refresh token", 401, "REFRESH_TOKEN_INVALID");
  }

  // Reuse detection: if an already-revoked token is replayed, revoke the entire family
  if (existing.revokedAt) {
    await revokeRefreshTokenFamily(existing.familyId);
    await recordAuditEvent({
      actorUserId: existing.userId,
      action: "auth.refresh_token_reuse_detected",
      resourceType: "refresh_token",
      resourceId: existing.id,
      requestId,
      ipAddress,
      metadata: { familyId: existing.familyId },
    });
    throw new AppError("Session compromised. Please log in again.", 401, "REFRESH_TOKEN_REUSED");
  }

  if (existing.expiresAt <= new Date()) {
    await revokeRefreshTokenById(existing.id);
    throw new AppError("Refresh token expired", 401, "REFRESH_TOKEN_EXPIRED");
  }

  if (!existing.user || existing.user.status !== "ACTIVE") {
    await revokeRefreshTokenFamily(existing.familyId);
    throw new AppError("Account is unavailable", 403, "ACCOUNT_SUSPENDED");
  }

  const safeUser = serializeUser(existing.user);

  const tokens = await prisma.$transaction(async (tx) => {
    const issued = await issueSessionTokens(
      safeUser,
      {
        familyId: existing.familyId,
        userAgent,
        ipAddress,
      },
      tx
    );

    await revokeRefreshTokenById(existing.id, issued.refreshTokenRecord.id, tx);
    return issued;
  });

  return {
    user: safeUser,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
}

export async function logoutUser({
  rawRefreshToken,
  actorUserId = null,
  requestId = null,
  ipAddress = null,
}) {
  if (rawRefreshToken) {
    const tokenHash = hashToken(rawRefreshToken);
    const existing = await findRefreshTokenByHash(tokenHash);
    if (existing) {
      await revokeRefreshTokenFamily(existing.familyId);
      await recordAuditEvent({
        actorUserId: actorUserId ?? existing.userId,
        action: "auth.logged_out",
        resourceType: "user",
        resourceId: existing.userId,
        requestId,
        ipAddress,
      });
    }
  }
}

export async function requestPasswordReset({
  email,
  requestId = null,
  ipAddress = null,
}) {
  const user = await findUserByEmail(email);

  // Always return a generic response to prevent email enumeration
  if (!user || user.status !== "ACTIVE") {
    return { requested: true };
  }

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await invalidateUserPasswordResetTokens(user.id, tx);
    await createPasswordResetToken(
      {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
      tx
    );

    await recordAuditEvent(
      {
        actorUserId: user.id,
        action: "auth.password_reset_requested",
        resourceType: "user",
        resourceId: user.id,
        requestId,
        ipAddress,
      },
      tx
    );
  });

  const response = { requested: true };
  // Never expose raw reset tokens in production (intended for email delivery)
  if (env.NODE_ENV !== "production") {
    response.debugResetToken = rawToken;
    response.expiresAt = expiresAt.toISOString();
  }
  return response;
}

export async function completePasswordReset({
  token,
  password,
  requestId = null,
  ipAddress = null,
}) {
  const tokenHash = hashToken(token);
  const record = await findPasswordResetTokenByHash(tokenHash);

  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    throw new AppError("Invalid or expired password reset token", 400, "INVALID_RESET_TOKEN");
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    await updateUserPassword(record.userId, passwordHash, tx);
    await markPasswordResetTokenUsed(record.id, tx);
    await revokeAllUserRefreshTokens(record.userId, tx);

    await recordAuditEvent(
      {
        actorUserId: record.userId,
        action: "auth.password_reset_completed",
        resourceType: "user",
        resourceId: record.userId,
        requestId,
        ipAddress,
      },
      tx
    );
  });

  return { reset: true };
}
