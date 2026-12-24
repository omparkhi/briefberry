import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const registerSchema = z.object({
  email: z.string().trim().email("Valid email address is required").max(255),
  password: passwordSchema,
  name: z.string().trim().min(1, "Name is required").max(120).optional(),
  organizationName: z.string().trim().min(2, "Workspace name must be at least 2 characters").max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  password: z.string().min(1, "Password is required").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Reset token is required"),
  password: passwordSchema,
});
