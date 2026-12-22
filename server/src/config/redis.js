import IORedis from "ioredis";
import env from "./env.js";
import logger from "./logger.js";

const redisLogger = logger.child({ component: "redis" });
const managedConnections = new Set();

function retryStrategy(times) {
  // Exponential backoff capped at 3 seconds; keep retrying so app recovers when Redis returns
  return Math.min(times * 200, 3000);
}

export function createRedisConnection(overrides = {}) {
  const connection = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy,
    ...overrides,
  });

  connection.on("ready", () => {
    redisLogger.info("Redis connection ready");
  });

  connection.on("reconnecting", (delay) => {
    redisLogger.warn({ delayMs: delay }, "Redis reconnecting");
  });

  connection.on("end", () => {
    redisLogger.info("Redis connection closed");
  });

  connection.on("error", (err) => {
    // Log only error code/message, never connection URL or credentials
    redisLogger.warn(
      { code: err.code, message: err.message },
      "Redis connection error"
    );
  });

  managedConnections.add(connection);
  return connection;
}

// Shared client used by health checks and BullMQ Queue instances (non-blocking operations)
let sharedClient = null;

export function getRedisClient() {
  if (!sharedClient) {
    sharedClient = createRedisConnection({
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      connectTimeout: 3000,
    });
  }
  return sharedClient;
}

export async function checkRedisHealth(timeoutMs = 2000) {
  const client = getRedisClient();
  const start = process.hrtime.bigint();

  let timer;
  try {
    if (client.status === "wait") {
      await Promise.race([
        client.connect(),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error("Redis connection timeout")),
            timeoutMs
          );
        }),
      ]);
      clearTimeout(timer);
    }

    const pong = await Promise.race([
      client.ping(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Redis ping timeout")),
          timeoutMs
        );
      }),
    ]);

    const durationNs = process.hrtime.bigint() - start;
    const latencyMs = Number((Number(durationNs) / 1e6).toFixed(2));

    return {
      connected: pong === "PONG",
      status: client.status,
      latencyMs,
    };
  } catch (err) {
    return {
      connected: false,
      status: client.status,
      error: err.message || "Redis unavailable",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function closeRedisConnections() {
  const connections = Array.from(managedConnections);
  managedConnections.clear();
  sharedClient = null;

  await Promise.allSettled(
    connections.map(async (conn) => {
      if (conn.status === "end" || conn.status === "close") {
        return;
      }
      try {
        await conn.quit();
      } catch {
        conn.disconnect();
      }
    })
  );
}
