import { randomUUID } from "node:crypto";
import env from "../../config/env.js";
import { AppError } from "../../middleware/errorHandler.js";

export const limits = Object.freeze({
  language: env.OCR_LANGUAGE, dpi: env.OCR_DPI, minConfidence: env.OCR_MIN_CONFIDENCE,
  maxDimension: env.OCR_MAX_DIMENSION, maxPixels: env.OCR_MAX_PIXELS,
  pageMs: env.OCR_PAGE_TIMEOUT_MS, budgetMs: env.OCR_BUDGET_MS,
  pages: env.OCR_MAX_PAGES, concurrency: env.OCR_CONCURRENCY,
});

export function remainingBudget(documents, config = limits) {
  const pages = config.pages - documents.reduce((n, d) => n + (d.ocrPages || 0), 0);
  const budgetMs = config.budgetMs - documents.reduce((n, d) => n + (d.ocrMs || 0), 0);
  if (pages < 0 || budgetMs < 0) {
    throw new AppError("Combined OCR limit exceeded. Remove a document and retry.", 400, "OCR_LIMIT");
  }
  return { ...config, pages, budgetMs };
}

// One lease per PDF that actually needs recognition. No waiting list.
export async function leaseOcr(redis, config) {
  const token = randomUUID();
  for (let i = 0; i < config.concurrency; i++) {
    const key = "briefberry:ocr:slot:" + i;
    if (await redis.set(key, token, "PX", config.budgetMs + 30000, "NX")) {
      return () => redis.eval(
        "if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end",
        1, key, token
      );
    }
  }
  throw new AppError("The scan reader is busy. Retry or remove this document.", 429, "OCR_BUSY");
}

export function combinePages(rows, reason, ocrPages, ocrMs) {
  let text = "";
  const pages = [];
  for (const row of rows) {
    const clean = row.text.replace(/\s+/g, " ").trim();
    let issue = row.pending ? reason : row.issue;
    const start = text.length + (text && clean ? 1 : 0);
    const part = clean.slice(0, Math.max(0, 30000 - start));
    if (part !== clean) issue = "text limit";
    if (part) text += (text ? " " : "") + part;
    pages.push({ page: row.page, method: row.method, start, length: part.length, issue });
  }
  const issues = pages.filter((p) => p.issue).map(({ page, issue }) => ({ page, issue }));
  return { text, pages, issues, truncated: issues.some((p) => p.issue === "text limit"), ocrPages, ocrMs };
}

// Watchdog runs outside the parser, so a blocked renderer or WASM thread can be killed.
export function superviseParser(child, input, { config = limits, acquire, signal, onScan, onMetrics } = {}) {
  let timer, rows, result, release, failure, began;
  let reason = "OCR interrupted";
  let count = 0;
  const elapsed = () => began == null ? 0 : Math.min(config.budgetMs, Math.ceil(performance.now() - began));
  return new Promise((resolve, reject) => {
    function stop(message, error) {
      reason = message;
      failure = error;
      child.kill();
    }
    function watch(ms, message) {
      clearTimeout(timer);
      timer = setTimeout(() => stop(message), ms);
    }
    const abort = () => stop("cancelled", new AppError("Upload cancelled.", 400, "CANCELLED"));
    const send = (data) => child.send(data, (error) => { if (error) child.kill(); });
    async function receive(message) {
      if (!message || child.killed) return;
      if (message.plan) {
        rows = message.plan;
        if (!config.pages || !config.budgetMs) {
          reason = config.pages ? "OCR time limit" : "OCR page limit";
          send(0);
          return;
        }
        const unlock = await acquire(config);
        if (!child.connected || child.killed) return unlock();
        release = unlock;
        began = performance.now();
        watch(Math.min(config.pageMs, config.budgetMs), "OCR timeout");
        send(config.pages);
      } else if (message.start) {
        const left = config.budgetMs - elapsed();
        if (left <= 0 || count >= config.pages) return stop(left <= 0 ? "OCR time limit" : "OCR page limit");
        count++;
        watch(Math.min(left, config.pageMs), left <= config.pageMs ? "OCR time limit" : "OCR page timeout");
        onScan?.(message.start);
        send(true);
      } else if (message.row) {
        rows[message.row.page - 1] = message.row;
        onMetrics?.({ initMs: message.row.initMs });
      } else if (message.result) {
        result = message.result;
        if (result.rows) rows = result.rows;
        if (result.finished && count) reason = "OCR page limit";
        onMetrics?.({ usage: message.usage });
      }
    }
    child.on("message", (msg) => receive(msg).catch((err) => stop("OCR unavailable", err)));
    function finish() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (failure) return reject(failure);
      const parsed = rows ? combinePages(rows, reason, count, elapsed()) : result;
      if (parsed?.text) return resolve(parsed);
      const issue = parsed?.issues?.[0]?.issue;
      reject(new AppError(issue
        ? `No usable text (${issue}, page ${parsed.issues[0].page}). Retry or use a clearer PDF.`
        : "Cannot extract text. Use a readable, unencrypted document (PDF up to 100 pages) or UTF-8 TXT.", 422, "UNREADABLE_DOCUMENT"));
    }
    child.once("error", () => stop("parser failed"));
    child.once("close", finish);
    watch(30000, "PDF inspection timeout");
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    else send({ ...input, config });
  }).finally(async () => {
    // A Redis disconnect still leaves a bounded lease.
    try { await release?.(); } catch { /* expires automatically */ }
  });
}
