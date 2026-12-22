import pino from "pino";
import env from "./env.js";

const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-api-key"]',
  "headers.authorization",
  "headers.cookie",
  'headers["x-api-key"]',
  "*.password",
  "*.token",
  "*.secret",
  "*.apiKey",
  "*.api_key",
  "*.DATABASE_URL",
  "*.REDIS_URL",
  "*.databaseUrl",
  "*.redisUrl",
  "password",
  "token",
  "secret",
  "apiKey",
  "api_key",
];

export function createLogger(bindings = {}) {
  const options = {
    level: env.LOG_LEVEL,
    base: {
      service: "briefberry-api",
      env: env.NODE_ENV,
      ...bindings,
    },
    redact: {
      paths: REDACT_PATHS,
      censor: "[REDACTED]",
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  };

  if (env.NODE_ENV === "development") {
    options.transport = {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
      },
    };
  }

  return pino(options);
}

const logger = createLogger();

export default logger;
