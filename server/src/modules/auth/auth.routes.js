import { Router } from "express";
import {
  requireAuth,
  authRateLimiter,
  passwordResetRateLimiter,
} from "./auth.middleware.js";
import {
  register,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  me,
} from "./auth.controller.js";

const router = Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/refresh", authRateLimiter, refresh);
router.post("/logout", logout);
router.post("/forgot-password", passwordResetRateLimiter, forgotPassword);
router.post("/reset-password", passwordResetRateLimiter, resetPassword);
router.get("/me", requireAuth, me);

export default router;
