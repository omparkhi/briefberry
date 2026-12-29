import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import logger from "../config/logger.js";

export const WEBSITE_ANALYSIS_QUEUE_NAME = "website-analysis";
export const WEBSITE_ANALYSIS_JOB_NAME = "analyze-website";

const queueLogger = logger.child({
  component: "queue",
  queue: WEBSITE_ANALYSIS_QUEUE_NAME,
});

export const WEBSITE_ANALYSIS_JOB_OPTIONS = Object.freeze({
  attempts: 3,
  backoff: {
    type: "exponential",
    delay: 2000,
  },
  removeOnComplete: {
    age: 86400,
    count: 200,
  },
  removeOnFail: {
    age: 604800,
    count: 500,
  },
});

let queueInstance = null;
let queueConnection = null;

export function getWebsiteAnalysisQueue() {
  if (!queueInstance) {
    queueConnection = createRedisConnection({
      enableOfflineQueue: true,
      maxRetriesPerRequest: 3,
    });

    queueInstance = new Queue(WEBSITE_ANALYSIS_QUEUE_NAME, {
      connection: queueConnection,
      defaultJobOptions: WEBSITE_ANALYSIS_JOB_OPTIONS,
    });

    queueInstance.on("error", (err) => {
      queueLogger.warn({ message: err.message }, "Website analysis queue error");
    });
  }
  return queueInstance;
}

export async function enqueueWebsiteAnalysisJob({
  analysisJobId,
  documentIds = [],
  organizationId,
  websiteUrl,
  requestedByUserId,
  idempotencyKey,
}) {
  const queue = getWebsiteAnalysisQueue();
  const bullmqJobId = `web-${analysisJobId}`;

  const job = await queue.add(
    WEBSITE_ANALYSIS_JOB_NAME,
    {
      analysisJobId,
      documentIds,
      organizationId,
      websiteUrl,
      requestedByUserId,
      idempotencyKey,
      schemaVersion: 1,
    },
    {
      jobId: bullmqJobId,
      ...WEBSITE_ANALYSIS_JOB_OPTIONS,
    }
  );

  queueLogger.info(
    { bullmqJobId: job.id, analysisJobId, organizationId },
    "Website analysis job enqueued"
  );

  return { bullmqJobId: job.id, queue: WEBSITE_ANALYSIS_QUEUE_NAME };
}

export async function getWebsiteAnalysisQueueHealth() {
  const queue = getWebsiteAnalysisQueue();
  const counts = await queue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed"
  );
  return { name: WEBSITE_ANALYSIS_QUEUE_NAME, counts };
}

export async function closeWebsiteAnalysisQueue() {
  if (queueInstance) {
    await queueInstance.close();
    queueInstance = null;
  }
  if (queueConnection) {
    try {
      await queueConnection.quit();
    } catch {
      queueConnection.disconnect();
    }
    queueConnection = null;
  }
}
