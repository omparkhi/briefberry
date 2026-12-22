import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { requestIdMiddleware, isValidRequestId } from "../src/middleware/requestId.js";
import { AppError, notFoundHandler, errorHandler } from "../src/middleware/errorHandler.js";

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(requestIdMiddleware);

  app.get("/ok", (req, res) => {
    res.status(200).json({ requestId: req.id });
  });

  app.get("/app-error", (_req, _res, next) => {
    next(new AppError("Invalid input", 422, "VALIDATION_FAILED"));
  });

  app.get("/boom", (_req, _res, next) => {
    next(new Error("Unexpected internal failure"));
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("Request ID & Error Handling Middleware (M00-T007)", () => {
  const app = createTestApp();

  it("validates request IDs correctly", () => {
    expect(isValidRequestId("req-123_abc.456")).toBe(true);
    expect(isValidRequestId("")).toBe(false);
    expect(isValidRequestId("invalid id with spaces")).toBe(false);
    expect(isValidRequestId("a".repeat(129))).toBe(false);
  });

  it("generates a unique X-Request-ID when missing", async () => {
    const res = await request(app).get("/ok");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.requestId).toBe(res.headers["x-request-id"]);
  });

  it("preserves a valid incoming X-Request-ID", async () => {
    const res = await request(app)
      .get("/ok")
      .set("X-Request-ID", "client-trace-001");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBe("client-trace-001");
    expect(res.body.requestId).toBe("client-trace-001");
  });

  it("replaces an invalid incoming X-Request-ID", async () => {
    const badId = "bad<script>id";
    const res = await request(app)
      .get("/ok")
      .set("X-Request-ID", badId);

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.headers["x-request-id"]).not.toBe(badId);
  });

  it("returns structured 404 JSON with requestId for unknown routes", async () => {
    const res = await request(app)
      .get("/does-not-exist")
      .set("X-Request-ID", "trace-404");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Route not found: GET /does-not-exist",
      },
      requestId: "trace-404",
    });
  });

  it("handles operational AppError with status code and code", async () => {
    const res = await request(app)
      .get("/app-error")
      .set("X-Request-ID", "trace-422");

    expect(res.status).toBe(422);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "VALIDATION_FAILED",
        message: "Invalid input",
      },
      requestId: "trace-422",
    });
  });

  it("handles unexpected errors with 500 and requestId", async () => {
    const res = await request(app)
      .get("/boom")
      .set("X-Request-ID", "trace-500");

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INTERNAL_ERROR");
    expect(res.body.requestId).toBe("trace-500");
  });
});
