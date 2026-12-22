import { checkRedisHealth } from "../config/redis.js";
import {
  TEST_QUEUE_NAME,
  enqueueTestJob,
  getTestJobStatus,
  getTestQueueHealth,
  closeTestQueue,
} from "./test.queue.js";

export {
  TEST_QUEUE_NAME,
  enqueueTestJob,
  getTestJobStatus,
  getTestQueueHealth,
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
    const testQueue = await getTestQueueHealth();
    return {
      healthy: true,
      redis,
      queues: [testQueue],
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
  await closeTestQueue();
}
