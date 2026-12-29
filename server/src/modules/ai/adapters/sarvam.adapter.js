import env from "../../../config/env.js";
import logger from "../../../config/logger.js";
import { AppError } from "../../../middleware/errorHandler.js";

const sarvamLogger = logger.child({ component: "ai-adapter", provider: "sarvam" });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue) {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (!Number.isNaN(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 10000);
  }
  const dateMs = Date.parse(headerValue);
  if (!Number.isNaN(dateMs)) {
    return Math.min(Math.max(dateMs - Date.now(), 0), 10000);
  }
  return null;
}

export function createSarvamAdapter({
  apiKey = env.SARVAM_API_KEY,
  baseUrl = env.SARVAM_API_BASE_URL,
  defaultModel = env.AI_MODEL,
  timeoutMs = env.AI_REQUEST_TIMEOUT_MS,
  maxRetries = env.AI_MAX_RETRIES,
  fetchFn = fetch,
} = {}) {
  return {
    provider: "sarvam",

    async completeChat({
      systemPrompt,
      userPrompt,
      model = defaultModel,
      temperature = 0.1,
      maxTokens = 4096,
      responseFormat = null,
      reasoningEffort = null,
    }) {
      if (!apiKey) {
        throw new AppError(
          "Sarvam AI is not configured. Set SARVAM_API_KEY in server/.env.",
          503,
          "AI_PROVIDER_NOT_CONFIGURED"
        );
      }

      const endpoint = `${baseUrl.replace(/\/$/, "")}/v2/chat/completions`;
      const startTime = process.hrtime.bigint();
      let lastError = null;

      const requestBody = {
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        ...(responseFormat ? { response_format: responseFormat } : {}),
        ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}),
      };

      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
          const response = await fetchFn(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "api-subscription-key": apiKey,
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });

          clearTimeout(timer);

          if (response.status === 429 || (response.status >= 500 && response.status <= 599)) {
            const retryAfterMs = parseRetryAfterMs(response.headers?.get?.("retry-after"));
            lastError = new AppError(
              `Sarvam AI temporarily unavailable (HTTP ${response.status})`,
              response.status === 429 ? 429 : 502,
              response.status === 429 ? "AI_RATE_LIMITED" : "AI_PROVIDER_ERROR"
            );

            if (attempt < maxRetries) {
              const delayMs = retryAfterMs ?? Math.min(500 * 2 ** attempt, 4000);
              sarvamLogger.warn(
                { endpoint, model, status: response.status, attempt: attempt + 1, delayMs },
                "Retrying transient Sarvam AI error"
              );
              await sleep(delayMs);
              continue;
            }
            throw lastError;
          }

          if (!response.ok) {
            sarvamLogger.error(
              { endpoint, model, status: response.status },
              "Sarvam AI non-retryable HTTP error"
            );
            throw new AppError(
              `Sarvam AI request failed (HTTP ${response.status})`,
              502,
              "AI_PROVIDER_ERROR"
            );
          }

          const payload = await response.json();
          const choice = payload?.choices?.[0];
          const content = choice?.message?.content;
          const finishReason = choice?.finish_reason ?? null;
          const requestId = payload?.id ?? null;
          const reasoningTokens =
            payload?.usage?.completion_tokens_details?.reasoning_tokens ?? null;
          const contentLength = typeof content === "string" ? content.length : 0;

          const usage = payload?.usage
            ? {
                promptTokens: payload.usage.prompt_tokens ?? null,
                completionTokens: payload.usage.completion_tokens ?? null,
                totalTokens: payload.usage.total_tokens ?? null,
                reasoningTokens,
              }
            : null;

          const durationNs = process.hrtime.bigint() - startTime;
          const latencyMs = Number((Number(durationNs) / 1e6).toFixed(2));

          if (typeof content !== "string" || !content.trim()) {
            sarvamLogger.error(
              {
                endpoint,
                requestId,
                model: payload?.model || model,
                httpStatus: response.status,
                finishReason,
                contentLength,
                usage,
                latencyMs,
              },
              "Sarvam AI returned empty message content"
            );
            throw new AppError(
              finishReason === "length"
                ? "Sarvam AI hit token limit before returning content"
                : "Sarvam AI returned an empty response",
              502,
              "AI_INVALID_OUTPUT"
            );
          }

          // Never fabricate pricing when provider does not expose cost or rate is unset
          const estimatedCostUsd = null;

          sarvamLogger.info(
            {
              provider: "sarvam",
              endpoint,
              requestId,
              model: payload?.model || model,
              httpStatus: response.status,
              finishReason,
              contentLength,
              latencyMs,
              usage,
              estimatedCostUsd,
            },
            "Sarvam AI completion succeeded"
          );

          return {
            provider: "sarvam",
            endpoint,
            requestId,
            model: payload?.model || model,
            httpStatus: response.status,
            finishReason,
            content,
            contentLength,
            latencyMs,
            usage,
            estimatedCostUsd,
          };
        } catch (err) {
          clearTimeout(timer);
          if (err?.name === "AbortError") {
            lastError = new AppError("Sarvam AI request timed out", 504, "AI_TIMEOUT");
            if (attempt < maxRetries) {
              await sleep(Math.min(500 * 2 ** attempt, 4000));
              continue;
            }
            throw lastError;
          }
          if (err instanceof AppError) {
            throw err;
          }
          lastError = new AppError("Sarvam AI request failed", 502, "AI_PROVIDER_ERROR");
          if (attempt < maxRetries) {
            await sleep(Math.min(500 * 2 ** attempt, 4000));
            continue;
          }
          throw lastError;
        }
      }

      throw lastError ?? new AppError("Sarvam AI request failed", 502, "AI_PROVIDER_ERROR");
    },
  };
}
