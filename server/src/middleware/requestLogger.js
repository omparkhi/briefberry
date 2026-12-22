import logger from "../config/logger.js";

export function requestLoggerMiddleware(req, res, next) {
  const startTime = process.hrtime.bigint();
  const path = req.path || (req.originalUrl ? req.originalUrl.split("?")[0] : "/");

  res.on("finish", () => {
    const durationNs = process.hrtime.bigint() - startTime;
    const durationMs = Number((Number(durationNs) / 1e6).toFixed(2));
    const log = req.log || logger;

    const entry = {
      requestId: req.id,
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs,
    };

    if (res.statusCode >= 500) {
      log.error(entry, "HTTP request failed");
    } else if (res.statusCode >= 400) {
      log.warn(entry, "HTTP request completed with client error");
    } else {
      log.info(entry, "HTTP request completed");
    }
  });

  next();
}

export default requestLoggerMiddleware;
