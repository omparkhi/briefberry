import { describe, it, expect } from "vitest";
import { validateEnv } from "../src/config/env.js";

describe("Environment validation (M00-T006)", () => {
  const validEnv = {
    DATABASE_URL: "postgresql://user:secretpass@127.0.0.1:5432/briefberry",
    REDIS_URL: "redis://127.0.0.1:6379",
  };

  it("accepts valid required variables and applies safe defaults", () => {
    const result = validateEnv(validEnv);

    expect(result.NODE_ENV).toBe("development");
    expect(result.PORT).toBe(5000);
    expect(result.DATABASE_URL).toBe(validEnv.DATABASE_URL);
    expect(result.REDIS_URL).toBe(validEnv.REDIS_URL);
    expect(result.LOG_LEVEL).toBe("debug");
    expect(result.CORS_ORIGIN).toBe("*");
  });

  it("coerces PORT string to integer and sets production log level", () => {
    const result = validateEnv({
      ...validEnv,
      NODE_ENV: "production",
      PORT: "8080",
    });

    expect(result.NODE_ENV).toBe("production");
    expect(result.PORT).toBe(8080);
    expect(result.LOG_LEVEL).toBe("info");
  });

  it("fails when DATABASE_URL is missing", () => {
    expect(() =>
      validateEnv({ REDIS_URL: "redis://127.0.0.1:6379" })
    ).toThrow(/DATABASE_URL/);
  });

  it("fails when REDIS_URL is missing", () => {
    expect(() =>
      validateEnv({ DATABASE_URL: validEnv.DATABASE_URL })
    ).toThrow(/REDIS_URL/);
  });

  it("rejects invalid DATABASE_URL protocol without leaking the value", () => {
    const badValue = "mysql://admin:supersecret@db.internal:3306/app";
    let caughtError;

    try {
      validateEnv({
        DATABASE_URL: badValue,
        REDIS_URL: validEnv.REDIS_URL,
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeDefined();
    expect(caughtError.message).toContain("DATABASE_URL");
    expect(caughtError.message).not.toContain("supersecret");
    expect(caughtError.message).not.toContain(badValue);
  });

  it("rejects invalid REDIS_URL protocol without leaking the value", () => {
    const badValue = "http://:myredispassword@redis.internal:6379";
    let caughtError;

    try {
      validateEnv({
        DATABASE_URL: validEnv.DATABASE_URL,
        REDIS_URL: badValue,
      });
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeDefined();
    expect(caughtError.message).toContain("REDIS_URL");
    expect(caughtError.message).not.toContain("myredispassword");
  });

  it("rejects invalid PORT range", () => {
    expect(() =>
      validateEnv({ ...validEnv, PORT: "99999" })
    ).toThrow(/PORT/);
  });
});
