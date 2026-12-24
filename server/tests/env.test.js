import { describe, it, expect } from "vitest";
import { validateEnv } from "../src/config/env.js";

describe("Environment validation (M00-T006 & M01)", () => {
  const validEnv = {
    DATABASE_URL: "postgresql://user:secretpass@127.0.0.1:5432/briefberry",
    REDIS_URL: "redis://127.0.0.1:6379",
    JWT_ACCESS_SECRET: "a-very-strong-secret-key-with-more-than-32-chars",
  };

  it("accepts valid required variables and applies safe defaults", () => {
    const result = validateEnv(validEnv);

    expect(result.NODE_ENV).toBe("development");
    expect(result.PORT).toBe(5000);
    expect(result.DATABASE_URL).toBe(validEnv.DATABASE_URL);
    expect(result.REDIS_URL).toBe(validEnv.REDIS_URL);
    expect(result.LOG_LEVEL).toBe("debug");
    expect(result.COOKIE_SECURE).toBe(false);
  });

  it("coerces PORT string to integer and sets production defaults", () => {
    const result = validateEnv({
      ...validEnv,
      NODE_ENV: "production",
      PORT: "8080",
    });

    expect(result.NODE_ENV).toBe("production");
    expect(result.PORT).toBe(8080);
    expect(result.LOG_LEVEL).toBe("info");
    expect(result.COOKIE_SECURE).toBe(true);
  });

  it("fails when DATABASE_URL is missing", () => {
    expect(() =>
      validateEnv({
        REDIS_URL: validEnv.REDIS_URL,
        JWT_ACCESS_SECRET: validEnv.JWT_ACCESS_SECRET,
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("fails when REDIS_URL is missing", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: validEnv.DATABASE_URL,
        JWT_ACCESS_SECRET: validEnv.JWT_ACCESS_SECRET,
      })
    ).toThrow(/REDIS_URL/);
  });

  it("fails when JWT_ACCESS_SECRET is missing or too short", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: validEnv.DATABASE_URL,
        REDIS_URL: validEnv.REDIS_URL,
      })
    ).toThrow(/JWT_ACCESS_SECRET/);

    expect(() =>
      validateEnv({
        ...validEnv,
        JWT_ACCESS_SECRET: "too-short",
      })
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it("rejects invalid DATABASE_URL protocol without leaking the value", () => {
    const badValue = "mysql://admin:supersecret@db.internal:3306/app";
    let caughtError;

    try {
      validateEnv({
        ...validEnv,
        DATABASE_URL: badValue,
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeDefined();
    expect(caughtError.message).toContain("DATABASE_URL");
    expect(caughtError.message).not.toContain("supersecret");
    expect(caughtError.message).not.toContain(badValue);
  });

  it("rejects invalid PORT range", () => {
    expect(() =>
      validateEnv({ ...validEnv, PORT: "99999" })
    ).toThrow(/PORT/);
  });
});
