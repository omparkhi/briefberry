import crypto from "node:crypto";
import logger from "../config/logger.js";

const REQUEST_ID_HEADER = "x-request-id";
const VALID_REQUEST_ID_REGEX = /^[A-Za-z0-9._-]{1,128}$/;

export function isValidRequestId(value) {
  return typeof value === "string" && VALID_REQUEST_ID_REGEX.test(value);
}

export function requestIdMiddleware(req, res, next) {
  const incomingId = req.get(REQUEST_ID_HEADER);
  const requestId = isValidRequestId(incomingId)
    ? incomingId
    : crypto.randomUUID();

  req.id = requestId;
  req.log = logger.child({ requestId });
  res.setHeader("X-Request-ID", requestId);

  next();
}

export default requestIdMiddleware;
