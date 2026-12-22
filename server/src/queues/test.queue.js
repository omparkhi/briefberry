import crypto from "node:crypto";
import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import logger from "../config/logger.js";

export const TEST_QUEUE_NAME = "system-test";
export const TEST_JOB_NAME = "system-test-job";

const queueLogger = logger.child({ component: "queue", queue: TEST_QUEUE_NAME });

export const DEFAULT_JOB_OPTIONS = Object.freeze({
  attempts: 3,
  backoff: {
    type: "exponential",
    delay: 1000,
  },
  removeOnComplete: {
    age: 3600,
    count: 100,
  },
  removeOnFail: {
    age: 86400,
    count: 200,
  },
});

let testQueueInstance = null;
let testQueueConnection = null;

export function getTestQueue() {
  if (!testQueueInstance) {
    testQueueConnection = createRedisConnection({
      enableOfflineQueue: true,
      maxRetriesPerRequest: 3,
    });

    testQueueInstance = new Queue(TEST_QUEUE_NAME, {
      connection: testQueueConnection,
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });

    testQueueInstance.on("error", (err) => {
      queueLogger.warn({ message: err.message }, "Queue error");
    });
  }

  return testQueueInstance;
}

export async function enqueueTestJob({ message = "Hello from Briefberry", idempotencyKey } = {}) {
  const queue = getTestQueue();
  const jobId = idempotencyKey
    ? `test-${idempotencyKey}`
    : `test-${crypto.randomUUID()}`;

  const job = await queue.add(
    TEST_JOB_NAME,
    {
      message,
      requestedAt: new Date().toISOString(),
    },
    {
      jobId,
      ...DEFAULT_JOB_OPTIONS,
    }
  );

  queueLogger.info({ jobId: job.id, jobName: job.name }, "Test job enqueued");

  return {
    id: job.id,
    name: job.name,
    queue: TEST_QUEUE_NAME,
  };
}

export async function getTestJobStatus(jobId) {
  const queue = getTestQueue();
  const job = await queue.getJob(jobId);

  if (!job) {
    return null;
  }

  const state = await job.getState();

  return {
    id: job.id,
    name: job.name,
    queue: TEST_QUEUE_NAME,
    state,
    attemptsMade: job.attemptsMade,
    data: job.data,
    result: job.returnvalue ?? null,
    failedReason: job.failedReason ?? null,
    timestamp: job.timestamp,
    processedOn: job.processedOn ?? null,
    finishedOn: job.finishedOn ?? null,
  };
}

export async function getTestQueueHealth() {
  const queue = getTestQueue();
  const counts = await queue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed"
  );

  return {
    name: TEST_QUEUE_NAME,
    counts,
  };
}

export async function closeTestQueue() {
  if (testQueueInstance) {
    await testQueueInstance.close();
    testQueueInstance = null;
  }
  if (testQueueConnection) {
    try {
      await testQueueConnection.quit();
    } catch {
      testQueueConnection.disconnect();
    }
    testQueueConnection = null;
  }
}
