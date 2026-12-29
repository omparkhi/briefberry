import { Worker } from "bullmq";
import { createRedisConnection } from "../config/redis.js";
import logger from "../config/logger.js";
import { WEBSITE_ANALYSIS_QUEUE_NAME } from "../queues/websiteAnalysis.queue.js";
import { executeWebsiteAnalysisJob } from "../modules/business-profile/businessProfile.service.js";

const workerLogger = logger.child({
  component: "worker",
  queue: WEBSITE_ANALYSIS_QUEUE_NAME,
});

export function createWebsiteAnalysisWorker() {
  const connection = createRedisConnection();

  const worker = new Worker(
    WEBSITE_ANALYSIS_QUEUE_NAME,
    async (job) => {
      const { analysisJobId, organizationId, websiteUrl } = job.data || {};
      workerLogger.info(
        {
          bullmqJobId: job.id,
          analysisJobId,
          organizationId,
          attempt: job.attemptsMade + 1,
        },
        "Processing website analysis job"
      );

      return executeWebsiteAnalysisJob({
        documentIds: job.data.documentIds,
        requestedByUserId: job.data.requestedByUserId,
        analysisJobId,
        organizationId,
        websiteUrl,
        bullmqJobId: job.id,
        onProgress: async (progress) => {
          await job.updateProgress(progress);
        },
      });
    },
    {
      connection,
      concurrency: 2,
    }
  );

  worker.on("ready", () => {
    workerLogger.info("Website analysis worker connected and ready");
  });

  worker.on("active", (job) => {
    workerLogger.info(
      {
        bullmqJobId: job.id,
        analysisJobId: job.data?.analysisJobId,
        organizationId: job.data?.organizationId,
      },
      "Website analysis job moved to active"
    );
  });

  worker.on("completed", (job) => {
    workerLogger.info(
      {
        bullmqJobId: job.id,
        analysisJobId: job.data?.analysisJobId,
        organizationId: job.data?.organizationId,
      },
      "Website analysis job completed"
    );
  });

  worker.on("failed", (job, err) => {
    workerLogger.error(
      {
        bullmqJobId: job?.id,
        analysisJobId: job?.data?.analysisJobId,
        organizationId: job?.data?.organizationId,
        attemptsMade: job?.attemptsMade,
        maxAttempts: job?.opts?.attempts,
        error: err?.message,
      },
      "Website analysis job failed"
    );
  });

  worker.on("error", (err) => {
    workerLogger.warn({ message: err.message }, "Website analysis worker error");
  });

  return { worker, connection };
}
