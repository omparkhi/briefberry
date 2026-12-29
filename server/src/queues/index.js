import { checkRedisHealth } from "../config/redis.js";
import {
  TEST_QUEUE_NAME,
  enqueueTestJob,
  getTestJobStatus,
  getTestQueueHealth,
  closeTestQueue,
} from "./test.queue.js";
import {
  WEBSITE_ANALYSIS_QUEUE_NAME,
  enqueueWebsiteAnalysisJob,
  getWebsiteAnalysisQueueHealth,
  closeWebsiteAnalysisQueue,
} from "./websiteAnalysis.queue.js";

export {
  TEST_QUEUE_NAME,
  enqueueTestJob,
  getTestJobStatus,
  getTestQueueHealth,
  WEBSITE_ANALYSIS_QUEUE_NAME,
  enqueueWebsiteAnalysisJob,
  getWebsiteAnalysisQueueHealth,
};

export async function getQueuesHealth() {
  const redis = await checkRedisHealth();

  if (!redis.connected) {
    return {
      healthy: false,
      redis,
      queues: [],
    };
  }

  try {
    const [testQueue, websiteAnalysisQueue] = await Promise.all([
      getTestQueueHealth(),
      getWebsiteAnalysisQueueHealth(),
    ]);
    return {
      healthy: true,
      redis,
      queues: [testQueue, websiteAnalysisQueue],
    };
  } catch (err) {
    return {
      healthy: false,
      redis,
      error: err.message || "Failed to query queue health",
      queues: [],
    };
  }
}

export async function closeAllQueues() {
  await Promise.allSettled([closeTestQueue(), closeWebsiteAnalysisQueue()]);
}
