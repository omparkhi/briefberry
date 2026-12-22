import { describe, it, expect, vi } from "vitest";
import request from "supertest";

const { mockCreate, mockCheckRedisHealth, mockGetQueuesHealth } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockCheckRedisHealth: vi.fn(),
  mockGetQueuesHealth: vi.fn(),
}));

vi.mock("../src/config/prisma.js", () => ({
  default: {
    healthCheck: {
      create: mockCreate,
    },
  },
}));

vi.mock("../src/config/redis.js", () => ({
  checkRedisHealth: mockCheckRedisHealth,
  closeRedisConnections: vi.fn(),
  createRedisConnection: vi.fn(),
  getRedisClient: vi.fn(),
}));

vi.mock("../src/queues/index.js", () => ({
  getQueuesHealth: mockGetQueuesHealth,
  enqueueTestJob: vi.fn(),
  getTestJobStatus: vi.fn(),
  closeAllQueues: vi.fn(),
}));

import app from "../src/app.js";

describe("Health API endpoints (M00-T007)", () => {
  it("GET /api/v1/health returns 200 and X-Request-ID", async () => {
    const res = await request(app).get("/api/v1/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe("ok");
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.body.requestId).toBe(res.headers["x-request-id"]);
  });

  it("GET /api/v1/db-health returns 200 when PostgreSQL succeeds", async () => {
    mockCreate.mockResolvedValueOnce({ id: "1", message: "ok" });

    const res = await request(app).get("/api/v1/db-health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(res.body.requestId).toBe(res.headers["x-request-id"]);
  });

  it("GET /api/v1/db-health returns 500 when PostgreSQL fails", async () => {
    mockCreate.mockRejectedValueOnce(new Error("DB down"));

    const res = await request(app).get("/api/v1/db-health");

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Database connection failed");
  });

  it("GET /api/v1/redis-health returns 200 when Redis is connected", async () => {
    mockCheckRedisHealth.mockResolvedValueOnce({
      connected: true,
      status: "ready",
      latencyMs: 1.2,
    });

    const res = await request(app).get("/api/v1/redis-health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.redis.connected).toBe(true);
  });

  it("GET /api/v1/redis-health returns 503 when Redis is unavailable", async () => {
    mockCheckRedisHealth.mockResolvedValueOnce({
      connected: false,
      status: "end",
      error: "Connection refused",
    });

    const res = await request(app).get("/api/v1/redis-health");

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.status).toBe("unavailable");
  });

  it("GET /api/v1/queues/health returns 200 when healthy", async () => {
    mockGetQueuesHealth.mockResolvedValueOnce({
      healthy: true,
      redis: { connected: true, latencyMs: 1.0 },
      queues: [{ name: "system-test", counts: { waiting: 0, active: 0, completed: 1, failed: 0, delayed: 0 } }],
    });

    const res = await request(app).get("/api/v1/queues/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.queues).toHaveLength(1);
  });
});
