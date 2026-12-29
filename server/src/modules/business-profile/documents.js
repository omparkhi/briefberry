import { fork } from "node:child_process";
import { createHash } from "node:crypto";
import { AppError } from "../../middleware/errorHandler.js";
import { checkRedisHealth, getRedisClient } from "../../config/redis.js";
import { leaseOcr, remainingBudget, superviseParser } from "./ocrBudget.js";

const maxBytes = 5 * 1024 * 1024;
const ttl = 86400;
let parsing = 0;

export function parseDocument(name, bytes, options = {}) {
  const type = name.split(".").at(-1).toLowerCase();
  if (!/^[^/\\\p{C}]{1,150}\.(pdf|docx|txt)$/iu.test(name) || !bytes?.length || bytes.length > maxBytes) {
    throw new AppError("Choose a nonempty PDF, DOCX or TXT up to 5 MB.", 400, "INVALID_DOCUMENT");
  }
  if (parsing >= 2) throw new AppError("Document processing is busy. Please retry.", 429, "DOCUMENT_BUSY");
  // Keep native PDF dependencies and malformed files out of the API process.
  const worker = fork(new URL("./documentParser.js", import.meta.url), {
    serialization: "advanced", execArgv: ["--max-old-space-size=192"],
    env: {}, stdio: ["ignore", "ignore", "ignore", "ipc"], windowsHide: true,
  });
  parsing++;
  return superviseParser(worker, { type, bytes }, {
    acquire: async (config) => leaseOcr(await storage(), config), ...options,
  }).finally(() => { parsing--; });
}

function key(org, user, id) {
  return `onboarding:document:${org}:${user}:${id}`;
}

async function storage() {
  if (!(await checkRedisHealth()).connected) {
    throw new AppError("Document storage unavailable. Please retry.", 503, "DOCUMENT_STORAGE");
  }
  return getRedisClient();
}

export async function stageDocument(org, user, name, bytes, { previous = [], signal, onScan } = {}) {
  const redis = await storage();
  const docs = await readDocuments(org, user, previous, redis);
  const contentHash = createHash("sha256").update(bytes).digest("hex");
  if (docs.some((d) => d.contentHash === contentHash)) {
    throw new AppError("Duplicate content. Remove this file.", 409, "DUPLICATE_DOCUMENT");
  }
  const parsed = await parseDocument(name, bytes, { config: remainingBudget(docs), signal, onScan });
  signal?.throwIfAborted();
  // Timing varies across retries. Only the actual extraction determines the receipt.
  const id = parsed.pages ? createHash("sha256").update(contentHash)
    .update(parsed.text).update(JSON.stringify(parsed.pages)).digest("hex") : contentHash;
  await redis.set(key(org, user, id), JSON.stringify({ name, contentHash, ...parsed }), "EX", ttl);
  const { truncated, issues = [], ocrPages = 0 } = parsed;
  return { id, name, size: bytes.length, truncated, issues, ocrPages, partial: truncated || issues.length > 0 };
}

export async function readDocuments(org, user, ids, store) {
  if (!ids.length) return [];
  const redis = store ?? await storage();
  const values = await redis.mget(...ids.map((id) => key(org, user, id)));
  const documents = values.map((value, index) => {
    if (!value) throw new AppError("Document unavailable or expired. Select your files again.", 409, "DOCUMENT_EXPIRED");
    const { name, text, truncated, pages, issues, ocrPages, ocrMs, contentHash } = JSON.parse(value);
    return {
      title: name, text, truncated, pages, issues, ocrPages, ocrMs, contentHash: contentHash || ids[index],
      sourceUrl: "urn:briefberry:document:" + ids[index],
      category: "document", fetchMethod: "upload", excerpt: text.slice(0, 300),
    };
  });
  if (new Set(documents.map((d) => d.contentHash)).size !== ids.length) {
    throw new AppError("Duplicate documents.", 400, "DUPLICATE_DOCUMENT");
  }
  remainingBudget(documents);
  return documents;
}
