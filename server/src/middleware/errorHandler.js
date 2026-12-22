import env from "../config/env.js";
import logger from "../config/logger.js";

export class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

export function notFoundHandler(req, res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.path}`,
      404,
      "NOT_FOUND"
    )
  );
}

export function errorHandler(err, req, res, _next) {
  const rawStatus = err.statusCode ?? err.status ?? 500;
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500;

  const isProduction = env.NODE_ENV === "production";
  const isServerError = statusCode >= 500;

  const code = err.code || (isServerError ? "INTERNAL_ERROR" : "REQUEST_ERROR");
  const message =
    isProduction && isServerError && !err.isOperational
      ? "Internal server error"
      : err.message || "Internal server error";

  const log = req.log || logger;
  const logPayload = {
    requestId: req.id,
    method: req.method,
    path: req.path,
    statusCode,
    code,
    err: {
      name: err.name,
      message: err.message,
      ...(isProduction ? {} : { stack: err.stack }),
    },
  };

  if (isServerError) {
    log.error(logPayload, "Unhandled server error");
  } else {
    log.warn(logPayload, "Request error");
  }

  const response = {
    success: false,
    error: {
      code,
      message,
    },
    requestId: req.id,
  };

  if (!isProduction && isServerError && err.stack) {
    response.error.stack = err.stack;
  }

  if (res.headersSent) {
    return;
  }

  res.status(statusCode).json(response);
}

export default errorHandler;
