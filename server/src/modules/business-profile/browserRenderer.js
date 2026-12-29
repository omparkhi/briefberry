import { chromium } from "playwright";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import { AppError } from "../../middleware/errorHandler.js";
import {
  validateAndNormalizeWebsiteUrl,
  resolveAndValidateHost,
} from "./urlSafety.js";

const browserLogger = logger.child({ component: "browser-renderer" });

const BLOCKED_RESOURCE_TYPES = new Set(["media", "font"]);
const MAX_REQUESTS_PER_PAGE = 80;

/**
 * Creates a hardened, isolated Playwright browser session scoped to a single crawl job.
 * Every navigation, redirect, XHR, and subresource request is validated through urlSafety.js.
 *
 * SECURITY LIMITATION NOTE:
 * Chromium's internal network stack performs its own DNS resolution after route interception;
 * for strict OS-level DNS-rebinding immunity in production, also block RFC1918/metadata egress
 * at the container/VPC firewall level.
 */
export async function createBrowserSession({
  timeoutMs = env.CRAWL_BROWSER_TIMEOUT_MS,
  resolver,
} = {}) {
  let browser = null;
  let context = null;

  async function ensureStarted() {
    if (browser && context) return context;

    browser = await chromium.launch({
      headless: true,
      args: [
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--disable-extensions",
        "--disable-background-networking",
        "--no-first-run",
      ],
    });

    context = await browser.newContext({
      userAgent: "BriefberryBot/1.0 (+https://briefberry.ai)",
      viewport: { width: 1280, height: 800 },
      acceptDownloads: false,
      serviceWorkers: "block",
      ignoreHTTPSErrors: false,
    });

    return context;
  }

  return {
    async renderPage(rawUrl) {
      const targetUrl = validateAndNormalizeWebsiteUrl(rawUrl);
      await resolveAndValidateHost(targetUrl.hostname, resolver);

      const ctx = await ensureStarted();
      const page = await ctx.newPage();
      let requestCount = 0;

      try {
        await page.route("**/*", async (route) => {
          const req = route.request();
          const reqUrl = req.url();
          const resourceType = req.resourceType();

          if (BLOCKED_RESOURCE_TYPES.has(resourceType)) {
            await route.abort("blockedbyclient");
            return;
          }

          if (reqUrl.startsWith("data:") && resourceType === "image") {
            await route.continue();
            return;
          }

          requestCount += 1;
          if (requestCount > MAX_REQUESTS_PER_PAGE) {
            await route.abort("blockedbyclient");
            return;
          }

          try {
            const parsed = validateAndNormalizeWebsiteUrl(reqUrl);
            await resolveAndValidateHost(parsed.hostname, resolver);
            await route.continue();
          } catch (err) {
            browserLogger.warn(
              { url: reqUrl.slice(0, 120), reason: err.code || "SSRF_BLOCKED" },
              "Blocked unsafe browser subresource request"
            );
            await route.abort("blockedbyclient");
          }
        });

        const response = await page.goto(targetUrl.toString(), {
          waitUntil: "domcontentloaded",
          timeout: timeoutMs,
        });

        // Wait briefly for SPA hydration / XHR content to settle
        try {
          await page.waitForLoadState("networkidle", { timeout: Math.min(timeoutMs, 6000) });
        } catch {
          // Non-fatal: long-polling sites never hit networkidle
        }
        await page.waitForTimeout(800);

        const finalUrl = page.url();
        // Revalidate final landed URL against SSRF guard
        const validatedFinal = validateAndNormalizeWebsiteUrl(finalUrl);
        await resolveAndValidateHost(validatedFinal.hostname, resolver);

        const html = await page.content();
        const statusCode = response ? response.status() : 200;

        if (!html || html.length > 5 * 1024 * 1024) {
          throw new AppError("Rendered page HTML exceeds safety limit", 413, "RESPONSE_TOO_LARGE");
        }

        return {
          finalUrl: validatedFinal.toString(),
          statusCode,
          contentType: "text/html",
          html,
          fetchMethod: "playwright",
        };
      } finally {
        await page.close().catch(() => {});
      }
    },

    async close() {
      if (context) {
        await context.close().catch(() => {});
        context = null;
      }
      if (browser) {
        await browser.close().catch(() => {});
        browser = null;
      }
    },
  };
}
