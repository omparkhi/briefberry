import robotsParser from "robots-parser";
import env from "../../config/env.js";
import logger from "../../config/logger.js";
import { safeFetchPublicPage, validateAndNormalizeWebsiteUrl } from "./urlSafety.js";
import {
  extractReadableContent,
  detectSpaShell,
  scoreBusinessUrl,
  classifySkippedPath,
  normalizeCrawlUrl,
  deduplicatePagesContent,
} from "./htmlExtractor.js";
import { createBrowserSession } from "./browserRenderer.js";

const crawlerLogger = logger.child({ component: "website-crawler" });
const BOT_USER_AGENT = "BriefberryBot/1.0";

function parseSitemapUrls(xmlText, origin) {
  const urls = [];
  const locRegex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match;
  while ((match = locRegex.exec(xmlText)) !== null) {
    try {
      const candidate = match[1].replace(/&amp;/g, "&").trim();
      const parsed = new URL(candidate);
      if (parsed.origin === origin && (parsed.protocol === "http:" || parsed.protocol === "https:")) {
        urls.push(normalizeCrawlUrl(parsed.toString()));
      }
    } catch {
      // Skip invalid URLs in sitemap
    }
    if (urls.length >= 100) break;
  }
  return urls;
}

async function fetchRobotsAndSitemaps(origin, fetchPageFn, timeoutMs) {
  const robotsUrl = `${origin}/robots.txt`;
  let robots = null;
  let robotsStatus = "missing";
  const sitemapUrls = [`${origin}/sitemap.xml`];

  try {
    const res = await fetchPageFn(robotsUrl, {
      allowedContentTypes: ["text/plain", "text/"],
      timeoutMs: Math.min(timeoutMs, 5000),
      maxBytes: 128 * 1024,
    });
    robots = robotsParser(robotsUrl, res.html || "");
    robotsStatus = "loaded";
    const declared = robots.getSitemaps();
    if (Array.isArray(declared)) {
      for (const sm of declared.slice(0, 3)) {
        try {
          if (new URL(sm).origin === origin && !sitemapUrls.includes(sm)) {
            sitemapUrls.push(sm);
          }
        } catch {
          // Ignore invalid sitemap declaration
        }
      }
    }
  } catch {
    robotsStatus = "unavailable";
  }

  const discoveredFromSitemaps = [];
  for (const smUrl of sitemapUrls.slice(0, 2)) {
    try {
      const res = await fetchPageFn(smUrl, {
        allowedContentTypes: ["xml", "text/plain", "text/"],
        timeoutMs: Math.min(timeoutMs, 5000),
        maxBytes: 512 * 1024,
      });
      const found = parseSitemapUrls(res.html || "", origin);
      discoveredFromSitemaps.push(...found);
    } catch {
      // Sitemap optional
    }
  }

  return {
    robots,
    robotsStatus,
    sitemapUrls: Array.from(new Set(discoveredFromSitemaps)),
  };
}

/**
 * Adaptive multi-page public website crawler:
 * - Honors robots.txt & sitemap.xml
 * - Prioritizes business-relevant pages (about, products, services, features, solutions, industries, pricing, customers, contact)
 * - Fast HTTP first, conditional Playwright rendering only for JS SPA shells
 * - Bounded concurrency, SSRF protection, dedupe, and full skip-reason reporting
 */
export async function crawlWebsite(
  startUrl,
  {
    maxPages = env.CRAWL_MAX_PAGES,
    concurrency = env.CRAWL_CONCURRENCY,
    maxBrowserPages = env.CRAWL_MAX_BROWSER_PAGES,
    pageTimeoutMs = env.CRAWL_PAGE_TIMEOUT_MS,
    browserTimeoutMs = env.CRAWL_BROWSER_TIMEOUT_MS,
    maxPageBytes = env.CRAWL_MAX_PAGE_BYTES,
    enableBrowserFallback = env.CRAWL_ENABLE_BROWSER_FALLBACK === "true",
    fetchPageFn = safeFetchPublicPage,
    extractFn = extractReadableContent,
    browserSessionFactory = createBrowserSession,
    onProgress = async () => {},
  } = {}
) {
  const validatedStart = validateAndNormalizeWebsiteUrl(startUrl);
  const startNorm = normalizeCrawlUrl(validatedStart.toString());
  let origin = validatedStart.origin;

  const isSameSiteOrigin = (candidateOrigin, referenceOrigin) => {
    if (candidateOrigin === referenceOrigin) return true;
    try {
      const a = new URL(candidateOrigin);
      const b = new URL(referenceOrigin);
      if (a.protocol !== b.protocol || a.port !== b.port) return false;
      const hostA = a.hostname.replace(/^www\./, "");
      const hostB = b.hostname.replace(/^www\./, "");
      return hostA === hostB;
    } catch {
      return false;
    }
  };

  const discovered = new Map(); // url -> { url, score, category, source }
  const queued = new Set();
  const visited = new Set();
  const skippedPages = [];
  const failedPages = [];
  const pages = [];
  const contentHashes = new Set();

  let renderedCount = 0;
  let isSpaDetected = false;
  let browserSession = null;

  const recordSkip = (url, reason) => {
    if (skippedPages.length < 60 && !skippedPages.some((s) => s.url === url)) {
      skippedPages.push({ url, reason });
    }
  };

  const considerUrl = (rawUrl, source) => {
    let norm;
    try {
      const parsed = new URL(rawUrl, startNorm);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
      if (!isSameSiteOrigin(parsed.origin, origin)) {
        return;
      }
      norm = normalizeCrawlUrl(parsed.toString());
    } catch {
      return;
    }

    if (visited.has(norm) || queued.has(norm)) return;

    const skipReason = classifySkippedPath(norm);
    if (skipReason) {
      recordSkip(norm, skipReason);
      return;
    }

    if (!discovered.has(norm)) {
      const { score, category } = scoreBusinessUrl(norm);
      discovered.set(norm, { url: norm, score, category, source });
      queued.add(norm);
    }
  };

  // Seed homepage
  discovered.set(startNorm, { url: startNorm, score: 110, category: "homepage", source: "input" });
  queued.add(startNorm);

  // Discover robots.txt & sitemap.xml
  let { robots, robotsStatus, sitemapUrls } = await fetchRobotsAndSitemaps(
    origin,
    fetchPageFn,
    pageTimeoutMs
  );

  for (const smUrl of sitemapUrls) {
    considerUrl(smUrl, "sitemap");
  }

  const pickNextBatch = (size) => {
    const candidates = Array.from(queued)
      .filter((u) => !visited.has(u))
      .map((u) => discovered.get(u))
      .sort((a, b) => b.score - a.score);

    const batch = [];
    for (const item of candidates) {
      if (batch.length >= size) break;
      if (robots && !robots.isAllowed(item.url, BOT_USER_AGENT)) {
        visited.add(item.url);
        queued.delete(item.url);
        recordSkip(item.url, "robots_disallowed");
        continue;
      }
      visited.add(item.url);
      queued.delete(item.url);
      batch.push(item);
    }
    return batch;
  };

  const fetchAndExtractOne = async (item) => {
    let fetchMethod = "http";
    let html = "";
    let finalUrl = item.url;
    let statusCode = 200;

    // 1. Try fast SSRF-safe HTTP fetch first
    const httpRes = await fetchPageFn(item.url, {
      timeoutMs: pageTimeoutMs,
      maxBytes: maxPageBytes,
    });
    html = httpRes.html;
    finalUrl = httpRes.finalUrl;
    statusCode = httpRes.statusCode;

    // 2. Check if HTML is a JS-rendered SPA shell -> conditional Playwright fallback
    const spaCheck = detectSpaShell(html);
    if (spaCheck.isSpa && enableBrowserFallback && renderedCount < maxBrowserPages) {
      isSpaDetected = true;
      if (!browserSession) {
        browserSession = await browserSessionFactory({ timeoutMs: browserTimeoutMs });
      }
      crawlerLogger.info(
        { url: item.url, reason: spaCheck.reason },
        "SPA shell detected — falling back to Playwright rendering"
      );
      const rendered = await browserSession.renderPage(finalUrl);
      html = rendered.html;
      finalUrl = rendered.finalUrl;
      statusCode = rendered.statusCode;
      fetchMethod = "playwright";
      renderedCount += 1;
    }

    const extracted = extractFn(html, finalUrl, { fetchMethod });
    return {
      ...extracted,
      httpStatus: statusCode,
      category: item.category,
      isSpaShell: spaCheck.isSpa,
    };
  };

  try {
    while (pages.length < maxPages) {
      const remaining = maxPages - pages.length;
      const batch = pickNextBatch(Math.min(concurrency, remaining));
      if (batch.length === 0) break;

      const results = await Promise.allSettled(batch.map((item) => fetchAndExtractOne(item)));

      for (let i = 0; i < results.length; i += 1) {
        const item = batch[i];
        const result = results[i];

        if (result.status === "rejected") {
          const err = result.reason;
          const code = err?.code || "FETCH_ERROR";
          failedPages.push({
            url: item.url,
            errorCode: code,
            reason: err?.message || "Failed to fetch page",
          });
          recordSkip(item.url, code === "SSRF_BLOCKED" ? "ssrf_blocked" : "fetch_error");
          continue;
        }

        const extracted = result.value;

        // If homepage redirected between apex and www (e.g. attendify.co.in -> www.attendify.co.in),
        // promote the canonical origin and re-discover sitemap/robots if needed.
        if (item.category === "homepage") {
          try {
            const finalOrigin = new URL(extracted.sourceUrl).origin;
            if (finalOrigin !== origin && isSameSiteOrigin(finalOrigin, origin)) {
              origin = finalOrigin;
              visited.add(normalizeCrawlUrl(extracted.sourceUrl));
              if (robotsStatus !== "loaded" || sitemapUrls.length === 0) {
                const refreshed = await fetchRobotsAndSitemaps(origin, fetchPageFn, pageTimeoutMs);
                if (refreshed.robots) {
                  robots = refreshed.robots;
                  robotsStatus = refreshed.robotsStatus;
                }
                for (const smUrl of refreshed.sitemapUrls) {
                  considerUrl(smUrl, "sitemap");
                }
              }
            }
          } catch {
            // Keep existing origin
          }
        }

        // Discover links from fetched/rendered page
        for (const link of extracted.discoveredLinks || []) {
          considerUrl(link, "link");
        }

        // Skip duplicate content pages (e.g. aliases redirecting to identical homepage)
        if (contentHashes.has(extracted.contentHash)) {
          recordSkip(extracted.sourceUrl, "duplicate_content");
          continue;
        }

        // Skip pages with no readable content and no title
        if (!extracted.text && !extracted.title) {
          recordSkip(extracted.sourceUrl, "empty_content");
          continue;
        }

        contentHashes.add(extracted.contentHash);
        pages.push(extracted);
      }

      const progressPct = Math.min(20 + Math.round((pages.length / maxPages) * 35), 55);
      await onProgress(progressPct, {
        pagesFetched: pages.length,
        pagesRendered: renderedCount,
        pagesDiscovered: discovered.size,
      });
    }
  } finally {
    if (browserSession) {
      await browserSession.close().catch(() => {});
    }
  }

  // Record remaining queued URLs skipped due to maxPages cap
  for (const url of queued) {
    if (!visited.has(url)) {
      recordSkip(url, "max_pages_limit");
    }
  }

  const dedupedPages = deduplicatePagesContent(pages);

  return {
    pages: dedupedPages,
    discoveredPages: Array.from(discovered.values()).slice(0, 60),
    fetchedPages: dedupedPages.map((p) => ({
      url: p.sourceUrl,
      title: p.title,
      category: p.category,
      fetchMethod: p.fetchMethod,
      textLength: p.text.length,
      httpStatus: p.httpStatus,
    })),
    renderedPages: renderedCount,
    skippedPages,
    failedPages,
    robotsStatus,
    isSpaDetected,
  };
}
