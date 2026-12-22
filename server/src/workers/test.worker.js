import { Worker } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import logger from "../config/logger.js";
import { TEST_QUEUE_NAME } from "../queues/test.queue.js";

const workerLogger = logger.child({
  component: "worker",
  queue: TEST_QUEUE_NAME,
});

export function createTestWorker() {
  const connection = createRedisConnection();

  const worker = new Worker(
    TEST_QUEUE_NAME,
    async (job) => {
      workerLogger.info(
        { jobId: job.id, jobName: job.name, attempt: job.attemptsMade + 1 },
        "Processing test job"
      );

      if (job.data?.simulateFailure === true) {
        throw new Error("Simulated test job failure");
      }

      return {
        status: "completed",
        jobId: job.id,
        echo: job.data?.message ?? "Hello from Briefberry",
        processedAt: new Date().toISOString(),
      };
    },
    {
      connection,
      concurrency: 5,
    }
  );

  worker.on("completed", (job, result) => {
    workerLogger.info(
      { jobId: job.id, jobName: job.name, resultStatus: result?.status },
      "Test job completed"
    );
  });

  worker.on("failed", (job, err) => {
    workerLogger.error(
      {
        jobId: job?.id,
        jobName: job?.name,
        attemptsMade: job?.attemptsMade,
        maxAttempts: job?.opts?.attempts,
        error: err?.message,
      },
      "Test job failed"
    );
  });

  worker.on("error", (err) => {
    workerLogger.warn({ message: err.message }, "Worker connection error");
  });

  return { worker, connection };
}
