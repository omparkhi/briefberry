import "dotenv/config";
import { z } from "zod";

const postgresUrlSchema = z
  .string({ required_error: "DATABASE_URL is required" })
  .min(1, "DATABASE_URL is required")
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
      } catch {
        return false;
      }
    },
    { message: "DATABASE_URL must be a valid postgres:// or postgresql:// URL" }
  );

const redisUrlSchema = z
  .string({ required_error: "REDIS_URL is required" })
  .min(1, "REDIS_URL is required")
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "redis:" || parsed.protocol === "rediss:";
      } catch {
        return false;
      }
    },
    { message: "REDIS_URL must be a valid redis:// or rediss:// URL" }
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce
    .number()
    .int("PORT must be an integer")
    .min(1, "PORT must be between 1 and 65535")
    .max(65535, "PORT must be between 1 and 65535")
    .default(5000),
  DATABASE_URL: postgresUrlSchema,
  REDIS_URL: redisUrlSchema,
  JWT_ACCESS_SECRET: z
    .string({ required_error: "JWT_ACCESS_SECRET is required" })
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().min(1).default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),
  INVITATION_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  APP_URL: z.string().url("APP_URL must be a valid URL").default("http://localhost:5173"),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional(),
  AI_PROVIDER: z.enum(["sarvam"]).default("sarvam"),
  AI_MODEL: z.string().min(1).default("sarvam-105b"),
  SARVAM_API_KEY: z.string().min(1).optional(),
  SARVAM_API_BASE_URL: z
    .string()
    .url("SARVAM_API_BASE_URL must be a valid URL")
    .default("https://api.sarvam.ai"),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(30000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  AI_CHUNK_MAX_CHARS: z.coerce.number().int().min(2000).max(40000).default(14000),
  OCR_LANGUAGE: z.literal("eng").default("eng"),
  OCR_CONCURRENCY: z.coerce.number().int().min(1).max(4).default(1),
  OCR_DPI: z.coerce.number().int().min(100).max(300).default(200),
  OCR_MAX_PAGES: z.coerce.number().int().min(1).max(100).default(20),
  OCR_PAGE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(30000),
  OCR_BUDGET_MS: z.coerce.number().int().min(1000).max(300000).default(180000),
  OCR_MAX_PIXELS: z.coerce.number().int().min(1000000).max(12000000).default(6000000),
  OCR_MAX_DIMENSION: z.coerce.number().int().min(1500).max(6000).default(4096),
  OCR_MIN_CONFIDENCE: z.coerce.number().int().min(50).max(95).default(65),
  CRAWL_MAX_PAGES: z.coerce.number().int().min(1).max(20).default(8),
  CRAWL_CONCURRENCY: z.coerce.number().int().min(1).max(5).default(3),
  CRAWL_MAX_BROWSER_PAGES: z.coerce.number().int().min(0).max(10).default(4),
  CRAWL_PAGE_TIMEOUT_MS: z.coerce.number().int().min(2000).max(30000).default(8000),
  CRAWL_BROWSER_TIMEOUT_MS: z.coerce.number().int().min(5000).max(45000).default(15000),
  CRAWL_MAX_PAGE_BYTES: z.coerce.number().int().min(65536).max(5242880).default(1048576),
  CRAWL_ENABLE_BROWSER_FALLBACK: z.enum(["true", "false"]).default("true"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .optional(),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
});

export function validateEnv(source = process.env) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const key = issue.path.join(".") || "ENVIRONMENT";
      return `  - ${key}: ${issue.message}`;
    });

    const message = [
      "Environment validation failed. Fix the following variables:",
      ...errors,
    ].join("\n");

    const error = new Error(message);
    error.name = "EnvValidationError";
    throw error;
  }

  const parsed = result.data;
  const defaultLogLevel =
    parsed.NODE_ENV === "production"
      ? "info"
      : parsed.NODE_ENV === "test"
        ? "silent"
        : "debug";

  const cookieSecure =
    parsed.COOKIE_SECURE !== undefined
      ? parsed.COOKIE_SECURE === "true"
      : parsed.NODE_ENV === "production";

  return Object.freeze({
    ...parsed,
    COOKIE_SECURE: cookieSecure,
    LOG_LEVEL: parsed.LOG_LEVEL ?? defaultLogLevel,
  });
}

let env;

try {
  env = validateEnv(process.env);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

export default env;
