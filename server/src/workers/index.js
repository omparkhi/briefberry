import "../config/env.js";
import logger from "../config/logger.js";
import { closeRedisConnections } from "../config/redis.js";
import { createTestWorker } from "./test.worker.js";
import { createWebsiteAnalysisWorker } from "./websiteAnalysis.worker.js";

const workerProcessLogger = logger.child({ component: "worker-process" });

const workers = [];
let shuttingDown = false;

function startWorkers() {
  const testWorker = createTestWorker();
  const websiteAnalysisWorker = createWebsiteAnalysisWorker();
  workers.push(testWorker, websiteAnalysisWorker);

  workerProcessLogger.info(
    { workerCount: workers.length },
    "Background worker process started"
  );
}

async function shutdown(signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  workerProcessLogger.info({ signal }, "Shutting down workers gracefully");

  await Promise.allSettled(
    workers.map(async ({ worker }) => {
      await worker.close();
    })
  );

  await closeRedisConnections();

  workerProcessLogger.info("Worker process shutdown complete");
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  workerProcessLogger.error(
    { error: reason instanceof Error ? reason.message : String(reason) },
    "Unhandled promise rejection in worker"
  );
});

startWorkers();
