import { Router } from "express";
import { z } from "zod";
import { checkRedisHealth } from "../config/redis.js";
import { enqueueTestJob, getTestJobStatus } from "../queues/index.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

const createTestJobSchema = z.object({
  message: z.string().min(1).max(500).optional(),
  idempotencyKey: z
    .string()
    .regex(/^[A-Za-z0-9._-]{1,100}$/, "idempotencyKey must be alphanumeric, '.', '_', or '-'")
    .optional(),
});

router.post("/test", async (req, res, next) => {
  try {
    const parsed = createTestJobSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return next(
        new AppError(
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
          400,
          "VALIDATION_ERROR"
        )
      );
    }

    const redis = await checkRedisHealth();
    if (!redis.connected) {
      return next(new AppError("Redis queue backend is unavailable", 503, "REDIS_UNAVAILABLE"));
    }

    const job = await enqueueTestJob(parsed.data);

    return res.status(202).json({
      success: true,
      job,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/test/:jobId", async (req, res, next) => {
  try {
    const redis = await checkRedisHealth();
    if (!redis.connected) {
      return next(new AppError("Redis queue backend is unavailable", 503, "REDIS_UNAVAILABLE"));
    }

    const status = await getTestJobStatus(req.params.jobId);
    if (!status) {
      return next(new AppError(`Job not found: ${req.params.jobId}`, 404, "JOB_NOT_FOUND"));
    }

    return res.status(200).json({
      success: true,
      job: status,
      requestId: req.id,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
