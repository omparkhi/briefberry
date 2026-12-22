import { Router } from "express";
import prisma from "../config/prisma.js";
import { checkRedisHealth } from "../config/redis.js";
import { getQueuesHealth } from "../queues/index.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
    requestId: req.id,
  });
});

router.get("/db-health", async (req, res) => {
  try {
    await prisma.healthCheck.create({
      data: {
        message: "Database connection successful",
      },
    });

    res.status(200).json({
      success: true,
      message: "Express connected to PostgreSQL through Prisma",
      requestId: req.id,
    });
  } catch (error) {
    req.log?.error({ err: { message: error.message } }, "Database health check failed");

    res.status(500).json({
      success: false,
      message: "Database connection failed",
      requestId: req.id,
    });
  }
});

router.get("/redis-health", async (req, res) => {
  const health = await checkRedisHealth();

  if (!health.connected) {
    return res.status(503).json({
      success: false,
      status: "unavailable",
      redis: health,
      requestId: req.id,
    });
  }

  return res.status(200).json({
    success: true,
    status: "ok",
    redis: health,
    requestId: req.id,
  });
});

router.get("/queues/health", async (req, res) => {
  const health = await getQueuesHealth();
  const statusCode = health.healthy ? 200 : 503;

  return res.status(statusCode).json({
    success: health.healthy,
    ...health,
    requestId: req.id,
  });
});

export default router;
