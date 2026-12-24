import { rateLimit } from "express-rate-limit";
import env from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";
import { findUserById } from "../users/user.repository.js";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "./token.util.js";

function extractAccessToken(req) {
  const authHeader = req.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  if (req.cookies && req.cookies[ACCESS_COOKIE_NAME]) {
    return req.cookies[ACCESS_COOKIE_NAME];
  }

  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      return next(new AppError("Invalid or expired access token", 401, "INVALID_ACCESS_TOKEN"));
    }

    const user = await findUserById(payload.sub);
    if (!user || user.status !== "ACTIVE") {
      return next(new AppError("User account not active", 401, "AUTH_REQUIRED"));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts. Please try again later.",
    },
  },
});

export const passwordResetRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many password reset requests. Please try again later.",
    },
  },
});
