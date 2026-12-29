import { z } from "zod";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import { AppError } from "../../middleware/errorHandler.js";
import { getAiAdapter } from "./ai.gateway.js";
import {
  ICP_SUGGESTION_PROMPT_VERSION,
  ICP_SUGGESTION_SYSTEM_PROMPT,
  buildIcpSuggestionUserPrompt,
} from "./prompts/icpSuggestion.v1.js";

const icpAiLogger = logger.child({ component: "icp-ai-suggestion" });

const stringList = (maxItems = 15, maxLen = 160) =>
  z.array(z.string().trim().min(1).max(maxLen)).max(maxItems).default([]);

export const icpEvidenceSchema = z.object({
  field: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().slice(0, 100) : v),
    z.string().min(1).max(100)
  ),
  value: z.string().trim().min(1).max(400),
  sourceType: z.preprocess((v) => {
    const s = String(v || "").trim().toUpperCase();
    if (s === "USER_CONFIRMED" || s === "CONFIRMED") return "USER_CONFIRMED";
    if (s === "SOURCE" || s === "EXPLICIT" || s === "STATED" || s === "DIRECT") return "SOURCE";
    if (s.includes("INFER") || s.includes("IMPL")) return "INFERRED";
    return "UNKNOWN";
  }, z.enum(["SOURCE", "USER_CONFIRMED", "INFERRED", "UNKNOWN"])),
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
  excerpt: z.string().max(400).nullable().optional(),
});

export const icpSuggestionSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(1).max(1000),
  industries: stringList(15, 120),
  geographies: stringList(15, 120),
  companySizes: stringList(10, 80),
  jobTitles: stringList(15, 120),
  departments: stringList(10, 100),
  seniorities: stringList(10, 60),
  keywords: stringList(20, 100),
  exclusions: stringList(20, 160),
  signals: stringList(15, 160),
  evidence: z.array(icpEvidenceSchema).max(20).default([]),
  rationale: z.string().trim().min(1).max(1200),
  confidence: z.preprocess((v) => {
    const s = String(v || "MEDIUM").trim().toUpperCase();
    if (s === "HIGH" || s === "MEDIUM" || s === "LOW") return s;
    return "MEDIUM";
  }, z.enum(["HIGH", "MEDIUM", "LOW"]).default("MEDIUM")),
  assumptions: stringList(15, 300),
  limitations: stringList(15, 300),
});

export const icpSuggestionsOutputSchema = z.object({
  suggestions: z.array(icpSuggestionSchema).min(1).max(6),
});

function parseJsonStrict(rawText) {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new AppError("AI returned an empty ICP suggestion response", 502, "AI_EMPTY_OUTPUT");
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError(
      "AI returned malformed JSON for ICP suggestions",
      502,
      "AI_INVALID_OUTPUT"
    );
  }
}

function capConfidence(confidence) {
  return confidence === "HIGH" ? "MEDIUM" : confidence;
}

function findMatchingUserConfirmedClaim(ev, confirmedClaims) {
  const evField = String(ev.field || "").trim().toLowerCase();
  const evValue = String(ev.value || "").trim().toLowerCase();
  if (!evField) return null;

  return (
    confirmedClaims.find((c) => {
      const cField = String(c.field || "").trim().toLowerCase();
      const cValue = String(c.value || "").trim().toLowerCase();
      if (cField !== evField) return false;
      // Require genuine value or URL alignment — field name alone is not enough
      if (evValue && cValue && (cValue === evValue || cValue.includes(evValue) || evValue.includes(cValue))) {
        return true;
      }
      if (ev.sourceUrl && c.sourceUrl && ev.sourceUrl === c.sourceUrl) {
        return true;
      }
      return false;
    }) || null
  );
}

export function sanitizeIcpSuggestions(suggestions, approvedContext) {
  const allowedUrls = new Set(
    [
      approvedContext.websiteUrl,
      ...(approvedContext.sources ?? []).map((s) => s.sourceUrl),
      ...(approvedContext.claims ?? []).map((c) => c.sourceUrl),
    ].filter(Boolean)
  );

  // Only genuine M02 claims explicitly confirmed by a user may carry USER_CONFIRMED status
  const confirmedClaims = (approvedContext.claims ?? []).filter(
    (c) => c && (c.userConfirmed === true || c.sourceType === "USER_CONFIRMED")
  );

  const seenNames = new Set();
  const distinct = [];

  for (const s of suggestions) {
    const nameKey = s.name.trim().toLowerCase();
    if (!nameKey || seenNames.has(nameKey)) continue;
    seenNames.add(nameKey);

    const verifiedEvidence = (s.evidence || []).map((ev) => {
      if (ev.sourceType === "USER_CONFIRMED") {
        const matched = findMatchingUserConfirmedClaim(ev, confirmedClaims);
        if (!matched) {
          // AI must NEVER fabricate USER_CONFIRMED — downgrade conservatively
          return {
            ...ev,
            sourceType: "INFERRED",
            sourceUrl: null,
            confidence: capConfidence(ev.confidence),
            sanitizedReason: "unverified_user_confirmed",
          };
        }
        // Preserve the original M02 claim's verified provenance & confidence (never upgrade!)
        return {
          field: matched.field,
          value: matched.value,
          sourceType: "USER_CONFIRMED",
          confidence: matched.confidence || "MEDIUM",
          sourceUrl: matched.sourceUrl ?? null,
          excerpt: matched.evidence ?? ev.excerpt ?? null,
        };
      }

      if (ev.sourceType === "SOURCE") {
        if (!ev.sourceUrl || !allowedUrls.has(ev.sourceUrl)) {
          return {
            ...ev,
            sourceType: "INFERRED",
            sourceUrl: null,
            confidence: capConfidence(ev.confidence),
            sanitizedReason: "unverified_source_url",
          };
        }
        return ev;
      }

      // INFERRED and UNKNOWN pass through without upgrading confidence
      return {
        ...ev,
        sourceUrl: ev.sourceUrl && allowedUrls.has(ev.sourceUrl) ? ev.sourceUrl : null,
      };
    });

    distinct.push({
      ...s,
      evidence: verifiedEvidence,
    });
  }

  return distinct;
}

export async function generateIcpSuggestions({
  approvedContext,
  maxSuggestions = 4,
  adapter = getAiAdapter(),
  model = env.AI_MODEL,
}) {
  if (!approvedContext || typeof approvedContext !== "object") {
    throw new AppError(
      "Approved business context is required to generate ICP suggestions",
      409,
      "BUSINESS_PROFILE_NOT_APPROVED"
    );
  }

  const userPrompt = buildIcpSuggestionUserPrompt(approvedContext, { maxSuggestions });
  const maxAttempts = 2;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const promptForAttempt =
        attempt === 1
          ? userPrompt
          : `${userPrompt}\n\nIMPORTANT: Your previous response was truncated or invalid JSON. Return a shorter, strictly valid, complete JSON object with 3 distinct ICPs and max 3 evidence items each.`;

      const completion = await adapter.completeChat({
        systemPrompt: ICP_SUGGESTION_SYSTEM_PROMPT,
        userPrompt: promptForAttempt,
        model,
        temperature: 0.2,
        maxTokens: 4096,
        responseFormat: { type: "json_object" },
      });

      const parsedJson = parseJsonStrict(completion.content);
      const validated = icpSuggestionsOutputSchema.safeParse(parsedJson);

      if (!validated.success) {
        icpAiLogger.warn(
          {
            provider: completion.provider,
            model: completion.model,
            attempt,
            issueCount: validated.error.issues.length,
            issues: validated.error.issues.slice(0, 6).map((iss) => ({
              path: iss.path.join("."),
              code: iss.code,
              message: iss.message,
            })),
          },
          "AI ICP suggestion output failed Zod validation"
        );
        throw new AppError(
          "AI ICP suggestion output did not match required schema",
          502,
          "AI_INVALID_OUTPUT"
        );
      }

      const suggestions = sanitizeIcpSuggestions(validated.data.suggestions, approvedContext);
      if (suggestions.length === 0) {
        throw new AppError(
          "AI returned no distinct valid ICP suggestions",
          502,
          "AI_INVALID_OUTPUT"
        );
      }

      icpAiLogger.info(
        {
          provider: completion.provider,
          model: completion.model,
          promptVersion: ICP_SUGGESTION_PROMPT_VERSION,
          suggestionCount: suggestions.length,
          latencyMs: completion.latencyMs,
          usage: completion.usage,
        },
        "AI ICP suggestions generated"
      );

      return {
        suggestions,
        meta: {
          provider: completion.provider,
          model: completion.model,
          promptVersion: ICP_SUGGESTION_PROMPT_VERSION,
          suggestionCount: suggestions.length,
          latencyMs: completion.latencyMs,
          usage: completion.usage,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (err) {
      lastErr = err;
      if (
        (err?.code === "AI_INVALID_OUTPUT" || err?.code === "AI_EMPTY_OUTPUT") &&
        attempt < maxAttempts
      ) {
        icpAiLogger.warn(
          { attempt, reason: err.message },
          "Retrying ICP suggestion generation after invalid AI output"
        );
        continue;
      }
      throw err;
    }
  }

  throw lastErr;
}
