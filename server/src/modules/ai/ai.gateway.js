import { z } from "zod";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import { AppError } from "../../middleware/errorHandler.js";
import { createSarvamAdapter } from "./adapters/sarvam.adapter.js";
import {
  BUSINESS_PROFILE_PROMPT_VERSION,
  BUSINESS_PROFILE_SYSTEM_PROMPT,
  buildBusinessProfileUserPrompt,
} from "./prompts/businessProfile.v2.js";

const aiLogger = logger.child({ component: "ai-gateway" });

export const claimSchema = z.object({
  field: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 100) : v),
    z.string().min(1).max(100)
  ),
  value: z.string().min(1).max(1000),
  sourceType: z.preprocess((v) => {
    const s = String(v || "").trim().toUpperCase();
    if (s === "SOURCE" || s === "EXPLICIT" || s === "STATED" || s === "DIRECT") return "SOURCE";
    if (s.includes("INFER") || s.includes("IMPL")) return "INFERRED";
    return "UNKNOWN";
  }, z.enum(["SOURCE", "INFERRED", "UNKNOWN"])),
  confidence: z.preprocess((v) => {
    const s = String(v || "MEDIUM").trim().toUpperCase();
    if (s === "HIGH" || s === "MEDIUM" || s === "LOW") return s;
    return "MEDIUM";
  }, z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM")),
  sourceUrl: z.preprocess((v) => {
    if (typeof v !== "string") return null;
    const trimmed = v.trim();
    if (!trimmed) return null;
    try {
      const u = new URL(trimmed);
      if (/^urn:briefberry:document:[a-f0-9]{64}$/.test(trimmed)) return trimmed;
      return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
    } catch {
      return null;
    }
  }, z.string().url().nullable()),
  evidence: z.string().max(600).nullable().optional(),
});

const stringListSchema = z.array(z.string().trim().min(1).max(240)).max(30).default([]);

export const businessProfileAiOutputSchema = z.object({
  companyName: z.string().max(200).nullable().optional(),
  description: z.string().max(2500).nullable().optional(),
  productsServices: stringListSchema,
  productFeatures: stringListSchema,
  valueProposition: z.string().max(1200).nullable().optional(),
  problemsSolved: stringListSchema,
  industriesServed: stringListSchema,
  targetCustomers: z.string().max(1200).nullable().optional(),
  buyerPersonas: stringListSchema,
  targetGeography: z.string().max(600).nullable().optional(),
  businessModel: z.string().max(400).nullable().optional(),
  differentiators: stringListSchema,
  preferredLanguage: z.string().min(2).max(16).default("en"),
  messagingTone: z.string().max(250).nullable().optional(),
  claims: z.array(claimSchema).max(50).default([]),
});

let customAdapter = null;

export function setAiAdapterForTesting(adapter) {
  customAdapter = adapter;
}

export function getAiAdapter() {
  if (customAdapter) return customAdapter;

  if (env.AI_PROVIDER === "sarvam") {
    return createSarvamAdapter();
  }

  throw new AppError(
    `Unsupported AI provider configured: ${env.AI_PROVIDER}`,
    500,
    "AI_PROVIDER_UNSUPPORTED"
  );
}

function parseJsonStrict(rawText) {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError(
      "AI returned malformed JSON that failed parsing",
      502,
      "AI_INVALID_OUTPUT"
    );
  }
}

/**
 * Validate claims against actually fetched source URLs.
 * Any claim citing an unknown/unfetched URL is downgraded to INFERRED with sourceUrl cleared (QA-008).
 */
export function sanitizeAndVerifyClaims(claims, allowedSourceUrls) {
  const allowedSet = new Set(allowedSourceUrls || []);

  return (claims || []).map((claim) => {
    const confidence = claim.confidence || (claim.sourceType === "SOURCE" ? "HIGH" : claim.sourceType === "UNKNOWN" ? "LOW" : "MEDIUM");
    if (claim.sourceType === "SOURCE") {
      if (!claim.sourceUrl || !allowedSet.has(claim.sourceUrl) || !claim.evidence) {
        return {
          ...claim,
          sourceType: "INFERRED",
          confidence: confidence === "HIGH" ? "MEDIUM" : confidence,
          sourceUrl: null,
          flaggedUnsupported: true,
        };
      }
      return { ...claim, confidence, flaggedUnsupported: false };
    }
    return {
      ...claim,
      confidence,
      sourceUrl: claim.sourceUrl && allowedSet.has(claim.sourceUrl) ? claim.sourceUrl : null,
      flaggedUnsupported: claim.sourceType === "UNKNOWN",
    };
  });
}

function dedupeStrings(lists, maxItems = 25) {
  const out = [];
  const seen = new Set();
  for (const list of lists) {
    for (const item of list || []) {
      const clean = String(item).trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        out.push(clean);
        if (out.length >= maxItems) return out;
      }
    }
  }
  return out;
}

function pickBestString(values) {
  return values.find((v) => typeof v === "string" && v.trim().length > 0) || null;
}

/**
 * Split crawled pages into bounded chunks so prompts stay safely inside context limits.
 */
export function chunkPagesForAi(pages, maxChars = env.AI_CHUNK_MAX_CHARS) {
  const chunks = [];
  let current = [];
  let currentLen = 0;

  for (const page of pages) {
    const pageLen = String(page.text || "").length + String(page.title || "").length + 200;
    if (current.length > 0 && currentLen + pageLen > maxChars) {
      chunks.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(page);
    currentLen += pageLen;
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * Deterministically merge structured profile results produced from multiple chunks.
 */
export function mergeBusinessProfileChunks(chunkResults) {
  if (chunkResults.length === 1) return chunkResults[0];

  const seenClaims = new Set();
  const mergedClaims = [];
  for (const r of chunkResults) {
    for (const claim of r.claims || []) {
      const key = `${claim.field}:${claim.value}`.toLowerCase();
      if (!seenClaims.has(key) && mergedClaims.length < 40) {
        seenClaims.add(key);
        mergedClaims.push(claim);
      }
    }
  }

  return {
    companyName: pickBestString(chunkResults.map((r) => r.companyName)),
    description: chunkResults
      .map((r) => r.description)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)[0] || null,
    productsServices: dedupeStrings(chunkResults.map((r) => r.productsServices), 25),
    productFeatures: dedupeStrings(chunkResults.map((r) => r.productFeatures), 30),
    valueProposition: pickBestString(chunkResults.map((r) => r.valueProposition)),
    problemsSolved: dedupeStrings(chunkResults.map((r) => r.problemsSolved), 20),
    industriesServed: dedupeStrings(chunkResults.map((r) => r.industriesServed), 20),
    targetCustomers: pickBestString(chunkResults.map((r) => r.targetCustomers)),
    buyerPersonas: dedupeStrings(chunkResults.map((r) => r.buyerPersonas), 15),
    targetGeography: pickBestString(chunkResults.map((r) => r.targetGeography)),
    businessModel: pickBestString(chunkResults.map((r) => r.businessModel)),
    differentiators: dedupeStrings(chunkResults.map((r) => r.differentiators), 20),
    preferredLanguage: pickBestString(chunkResults.map((r) => r.preferredLanguage)) || "en",
    messagingTone: pickBestString(chunkResults.map((r) => r.messagingTone)),
    claims: mergedClaims,
  };
}

export async function generateStructuredBusinessProfile({
  pages,
  adapter = getAiAdapter(),
  model = env.AI_MODEL,
  maxChunkChars = env.AI_CHUNK_MAX_CHARS,
}) {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new AppError(
      "At least one website page is required for analysis",
      400,
      "NO_WEBSITE_CONTENT"
    );
  }

  const allowedUrls = pages.map((p) => p.sourceUrl);
  const extractedChars = pages.reduce((sum, p) => sum + String(p.text || "").length, 0);
  const chunks = chunkPagesForAi(pages, maxChunkChars);

  const chunkProfiles = [];
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalReasoningTokens = 0;
  let totalLatencyMs = 0;
  let finalProvider = env.AI_PROVIDER;
  let finalModel = model;

  for (let i = 0; i < chunks.length; i += 1) {
    const userPrompt = buildBusinessProfileUserPrompt(chunks[i], {
      chunkIndex: i,
      totalChunks: chunks.length,
    });

    const maxChunkAttempts = 2;
    let lastChunkErr = null;
    let succeeded = false;

    for (let attempt = 1; attempt <= maxChunkAttempts; attempt += 1) {
      try {
        const promptForAttempt =
          attempt === 1
            ? userPrompt
            : `${userPrompt}\n\nIMPORTANT: Your previous response was truncated or invalid JSON. Return a shorter, strictly valid, complete JSON object (max 6 items per list, max 10 claims, short evidence quotes).`;

        const completion = await adapter.completeChat({
          systemPrompt: BUSINESS_PROFILE_SYSTEM_PROMPT,
          userPrompt: promptForAttempt,
          model,
          temperature: 0.1,
          maxTokens: 6144,
          responseFormat: { type: "json_object" },
        });

        const parsedJson = parseJsonStrict(completion.content);
        const validated = businessProfileAiOutputSchema.safeParse(parsedJson);

        if (!validated.success) {
          aiLogger.warn(
            {
              provider: completion.provider,
              model: completion.model,
              chunk: i + 1,
              totalChunks: chunks.length,
              attempt,
              issueCount: validated.error.issues.length,
              issues: validated.error.issues.slice(0, 8).map((iss) => ({
                path: iss.path.join("."),
                code: iss.code,
                message: iss.message,
              })),
            },
            "AI business profile output failed Zod schema validation"
          );
          throw new AppError(
            "AI output did not match required business profile schema",
            502,
            "AI_INVALID_OUTPUT"
          );
        }

        chunkProfiles.push(validated.data);
        finalProvider = completion.provider;
        finalModel = completion.model;
        totalLatencyMs += Number(completion.latencyMs || 0);
        totalPromptTokens += completion.usage?.promptTokens || 0;
        totalCompletionTokens += completion.usage?.completionTokens || 0;
        totalReasoningTokens += completion.usage?.reasoningTokens || 0;
        succeeded = true;
        break;
      } catch (err) {
        lastChunkErr = err;
        if (err?.code === "AI_INVALID_OUTPUT" && attempt < maxChunkAttempts) {
          aiLogger.warn(
            { chunk: i + 1, totalChunks: chunks.length, attempt, reason: err.message },
            "Retrying chunk after invalid AI JSON/schema output"
          );
          continue;
        }
        break;
      }
    }

    if (!succeeded) {
      // Only allow skipping a secondary chunk if at least one valid chunk already succeeded
      if (!chunks[i].some((part) => part.category === "document") &&
          chunks.length > 1 && chunkProfiles.length > 0 && lastChunkErr?.code === "AI_INVALID_OUTPUT") {
        aiLogger.warn(
          { chunk: i + 1, totalChunks: chunks.length, reason: lastChunkErr.message },
          "Skipping invalid secondary chunk — keeping valid chunk results"
        );
        continue;
      }
      throw lastChunkErr;
    }
  }

  const merged = mergeBusinessProfileChunks(chunkProfiles);
  const verifiedClaims = sanitizeAndVerifyClaims(merged.claims, allowedUrls);

  // Final validation pass on the merged output
  const finalValidated = businessProfileAiOutputSchema.safeParse({
    ...merged,
    claims: verifiedClaims,
  });
  if (!finalValidated.success) {
    throw new AppError(
      "Merged AI business profile failed schema validation",
      502,
      "AI_INVALID_OUTPUT"
    );
  }

  const usage = {
    promptTokens: totalPromptTokens,
    completionTokens: totalCompletionTokens,
    totalTokens: totalPromptTokens + totalCompletionTokens,
    reasoningTokens: totalReasoningTokens,
  };

  aiLogger.info(
    {
      provider: finalProvider,
      model: finalModel,
      promptVersion: BUSINESS_PROFILE_PROMPT_VERSION,
      pageCount: pages.length,
      extractedChars,
      chunkCount: chunks.length,
      latencyMs: Number(totalLatencyMs.toFixed(2)),
      usage,
    },
    "Structured business profile generated"
  );

  return {
    profile: {
      ...finalValidated.data,
      claims: verifiedClaims,
    },
    meta: {
      provider: finalProvider,
      model: finalModel,
      promptVersion: BUSINESS_PROFILE_PROMPT_VERSION,
      pageCount: pages.length,
      extractedChars,
      chunkCount: chunks.length,
      latencyMs: Number(totalLatencyMs.toFixed(2)),
      usage,
      estimatedCostUsd: null,
      analyzedAt: new Date().toISOString(),
    },
  };
}
