import { AppError } from "../../middleware/errorHandler.js";
import { listUserOrganizations } from "../organizations/organization.service.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "./auth.validation.js";
import {
  registerUser,
  loginUser,
  refreshSession,
  logoutUser,
  requestPasswordReset,
  completePasswordReset,
} from "./auth.service.js";
import {
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  clearAuthCookies,
} from "./token.util.js";

function parseOrThrow(schema, payload) {
  const result = schema.safeParse(payload ?? {});
  if (!result.success) {
    const message = result.error.issues
      .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      .join("; ");
    throw new AppError(message, 400, "VALIDATION_ERROR");
  }
  return result.data;
}

export async function register(req, res, next) {
  try {
    const data = parseOrThrow(registerSchema, req.body);
    const result = await registerUser({
      ...data,
      requestId: req.id,
      ipAddress: req.ip,
      userAgent: req.get("user-agent") ?? null,
    });

    setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    return res.status(201).json({
      success: true,
      user: result.user,
      organization: result.organization,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const data = parseOrThrow(loginSchema, req.body);
    const result = await loginUser({
      ...data,
      requestId: req.id,
      ipAddress: req.ip,
      userAgent: req.get("user-agent") ?? null,
    });

    setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    const organizations = await listUserOrganizations(result.user.id);

    return res.status(200).json({
      success: true,
      user: result.user,
      organizations,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
}

export async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || null;
    const result = await refreshSession({
      rawRefreshToken,
      requestId: req.id,
      ipAddress: req.ip,
      userAgent: req.get("user-agent") ?? null,
    });

    setAuthCookies(res, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    return res.status(200).json({
      success: true,
      user: result.user,
      requestId: req.id,
    });
  } catch (err) {
    clearAuthCookies(res);
    return next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || null;
    await logoutUser({
      rawRefreshToken,
      actorUserId: req.user?.id ?? null,
      requestId: req.id,
      ipAddress: req.ip,
    });

    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
      requestId: req.id,
    });
  } catch (err) {
    clearAuthCookies(res);
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const data = parseOrThrow(forgotPasswordSchema, req.body);
    const result = await requestPasswordReset({
      email: data.email,
      requestId: req.id,
      ipAddress: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, password reset instructions have been sent.",
      ...result,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const data = parseOrThrow(resetPasswordSchema, req.body);
    await completePasswordReset({
      token: data.token,
      password: data.password,
      requestId: req.id,
      ipAddress: req.ip,
    });

    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: "Password has been reset. Please log in with your new password.",
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const organizations = await listUserOrganizations(req.user.id);
    return res.status(200).json({
      success: true,
      user: req.user,
      organizations,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
}
