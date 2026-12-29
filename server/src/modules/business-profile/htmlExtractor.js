import crypto from "node:crypto";
import * as cheerio from "cheerio";

export const PAGE_PRIORITY_RULES = [
  { keywords: ["product", "products", "platform", "features", "feature"], score: 100, category: "product" },
  { keywords: ["service", "services", "solution", "solutions", "capabilities"], score: 95, category: "solutions" },
  { keywords: ["about", "about-us", "company", "who-we-are", "our-story", "mission"], score: 90, category: "about" },
  { keywords: ["industries", "industry", "use-cases", "use-case", "sectors", "verticals"], score: 85, category: "industries" },
  { keywords: ["pricing", "plans", "packages"], score: 82, category: "pricing" },
  { keywords: ["case-studies", "case-study", "customers", "customer-stories", "testimonials", "clients"], score: 78, category: "proof" },
  { keywords: ["contact", "contact-us", "get-in-touch", "reach-us"], score: 65, category: "contact" },
  { keywords: ["how-it-works", "why-us", "overview", "integrations"], score: 60, category: "overview" },
];

export const BLOCKED_PATH_PREFIXES = [
  "/login",
  "/signin",
  "/sign-in",
  "/signup",
  "/sign-up",
  "/register",
  "/logout",
  "/auth",
  "/admin",
  "/account",
  "/dashboard",
  "/app/",
  "/wp-admin",
  "/wp-login",
  "/api/",
  "/cart",
  "/checkout",
  "/search",
  "/privacy",
  "/terms",
  "/legal",
  "/cookie",
  "/careers",
  "/jobs",
];

const SKIP_EXTENSIONS_REGEX =
  /\.(pdf|zip|gz|tar|png|jpg|jpeg|gif|svg|webp|ico|mp4|webm|mp3|wav|css|js|mjs|json|xml|txt|woff2?|ttf|eot)$/i;

export function scoreBusinessUrl(urlString) {
  try {
    const parsed = new URL(urlString);
    const pathLower = parsed.pathname.toLowerCase().replace(/\/+$/, "") || "/";
    if (pathLower === "/") return { score: 110, category: "homepage" };

    // Deprioritize deep blog/tag/author archives
    if (/^\/(blog|news|tag|tags|author|category|page)\//.test(pathLower)) {
      return { score: 15, category: "blog" };
    }

    const segments = pathLower.split("/").filter(Boolean);
    for (const rule of PAGE_PRIORITY_RULES) {
      if (rule.keywords.some((kw) => pathLower.includes(kw))) {
        // Favor shallow canonical pages like /pricing over /solutions/a/b/c
        const depthPenalty = Math.max(0, (segments.length - 1) * 8);
        return { score: Math.max(rule.score - depthPenalty, 20), category: rule.category };
      }
    }

    return { score: segments.length === 1 ? 35 : 20, category: "general" };
  } catch {
    return { score: 0, category: "invalid" };
  }
}

export function classifySkippedPath(urlString) {
  try {
    const parsed = new URL(urlString);
    const pathLower = parsed.pathname.toLowerCase();
    if (SKIP_EXTENSIONS_REGEX.test(pathLower)) return "non_html";
    if (BLOCKED_PATH_PREFIXES.some((p) => pathLower.startsWith(p))) return "blocked_path";
    if (parsed.search && /[?&](q|search|s|page|sort|filter)=/i.test(parsed.search)) {
      return "search_or_filter";
    }
    return null;
  } catch {
    return "invalid_url";
  }
}

export function normalizeCrawlUrl(rawUrl, baseUrl = null) {
  const parsed = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
  parsed.hash = "";
  parsed.protocol = parsed.protocol.toLowerCase();
  parsed.hostname = parsed.hostname.toLowerCase();
  // Strip tracking params
  for (const key of Array.from(parsed.searchParams.keys())) {
    if (/^(utm_|fbclid|gclid|ref|source)/i.test(key)) {
      parsed.searchParams.delete(key);
    }
  }
  // Remove trailing slash except on root
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, "");
  }
  return parsed.toString();
}

/**
 * Detect client-rendered JavaScript SPA shells (minimal HTML, empty body, root mount node).
 */
export function detectSpaShell(html) {
  if (typeof html !== "string" || !html.trim()) {
    return { isSpa: true, reason: "empty_html" };
  }

  const $ = cheerio.load(html);
  const hasRootMount = Boolean(
    $("#root, #app, #__next, #__nuxt, [data-reactroot], app-root").length
  );
  const scriptCount = $("script[src], script[type='module']").length;

  // Measure visible text without scripts/styles
  const clone = cheerio.load(html);
  clone("script, style, noscript, svg, template").remove();
  const visibleText = clone("body").text().replace(/\s+/g, " ").trim();
  const linkCount = clone("a[href]").length;

  if (hasRootMount && visibleText.length < 180) {
    return { isSpa: true, reason: "spa_root_empty_body" };
  }
  if (visibleText.length < 100 && scriptCount >= 1) {
    return { isSpa: true, reason: "minimal_html_with_scripts" };
  }
  if (hasRootMount && linkCount <= 2 && visibleText.length < 300) {
    return { isSpa: true, reason: "spa_root_minimal_links" };
  }

  return { isSpa: false, reason: null };
}

function extractJsonLd($) {
  const summaries = [];
  $('script[type="application/ld+json"]').each((_idx, el) => {
    const raw = $(el).text().trim();
    if (!raw || raw.length > 12000) return;
    try {
      const data = JSON.parse(raw);
      const items = Array.isArray(data) ? data : data?.["@graph"] || [data];
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const type = item["@type"];
        const name = item.name;
        const description = item.description;
        if (name || description) {
          summaries.push(
            [
              type ? `Type: ${Array.isArray(type) ? type.join(", ") : type}` : null,
              name ? `Name: ${String(name).slice(0, 150)}` : null,
              description ? `Description: ${String(description).slice(0, 400)}` : null,
              item.address?.addressLocality || item.address?.addressCountry
                ? `Location: ${[item.address.addressLocality, item.address.addressRegion, item.address.addressCountry].filter(Boolean).join(", ")}`
                : null,
            ]
              .filter(Boolean)
              .join(" | ")
          );
        }
      }
    } catch {
      // Ignore malformed JSON-LD silently
    }
  });
  return summaries.slice(0, 8);
}

function extractContactHints(rawText) {
  const emails = Array.from(
    new Set(rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [])
  )
    .filter((e) => !/(example\.com|sentry\.io|wixpress\.com|@2x)/i.test(e))
    .slice(0, 5);

  const phones = Array.from(
    new Set(rawText.match(/\+?\d[\d\s\-()]{7,18}\d/g) || [])
  ).slice(0, 3);

  return { emails, phones };
}

export function extractReadableContent(
  html,
  pageUrl,
  { maxTextLength = 6500, fetchMethod = "http" } = {}
) {
  const $ = cheerio.load(typeof html === "string" ? html : "");
  const origin = new URL(pageUrl).origin;
  const currentNorm = normalizeCrawlUrl(pageUrl);

  // 1. Discover ALL same-origin internal links BEFORE removing nav/header/footer
  const discoveredLinks = [];
  const seenLinks = new Set();

  $("a[href]").each((_idx, el) => {
    const href = $(el).attr("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("javascript:")
    ) {
      return;
    }

    let normalized;
    try {
      const resolved = new URL(href, pageUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return;
      if (resolved.origin !== origin) return;
      normalized = normalizeCrawlUrl(resolved.toString());
    } catch {
      return;
    }

    if (normalized === currentNorm || seenLinks.has(normalized)) return;
    seenLinks.add(normalized);
    discoveredLinks.push(normalized);
  });

  // 2. Capture structured metadata & contact hints BEFORE stripping footer/scripts
  const jsonLd = extractJsonLd($);
  const fullTextForContact = $("body").text().replace(/\s+/g, " ").trim();
  const contactHints = extractContactHints(fullTextForContact);

  const title = ($("title").first().text() || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const ogTitle = ($('meta[property="og:title"]').attr("content") || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  const metaDescription = (
    $('meta[name="description"]').attr("content") ||
    $('meta[property="og:description"]').attr("content") ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);

  // 3. Remove scripts, styles, cookie banners, modals, nav, boilerplate
  $(
    [
      "script",
      "style",
      "noscript",
      "svg",
      "iframe",
      "object",
      "embed",
      "canvas",
      "template",
      "form",
      "nav",
      "footer",
      "aside",
      "[role='banner']",
      "[role='navigation']",
      "[role='contentinfo']",
      "[id*='cookie' i]",
      "[class*='cookie' i]",
      "[id*='consent' i]",
      "[class*='consent' i]",
      "[class*='gdpr' i]",
      "[class*='newsletter-popup' i]",
    ].join(", ")
  ).remove();

  // Remove HTML comments
  $("*")
    .contents()
    .filter((_idx, node) => node.type === "comment")
    .remove();

  // 4. Extract headings (h1, h2, h3)
  const headings = [];
  const seenHeadings = new Set();
  $("h1, h2, h3").each((_idx, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    const key = text.toLowerCase();
    if (text && text.length >= 2 && text.length <= 180 && !seenHeadings.has(key) && headings.length < 25) {
      seenHeadings.add(key);
      headings.push(text);
    }
  });

  // 5. Prioritize <main> or <article> when rich, otherwise use <body>
  const mainEl = $("main, article, [role='main']").first();
  const rootEl = mainEl.length && mainEl.text().trim().length >= 150 ? mainEl : $("body");

  const blocks = [];
  const seenBlocks = new Set();
  rootEl.find("h1, h2, h3, h4, p, li, dt, dd, blockquote, td").each((_idx, el) => {
    // Skip nested blocks whose parent already provides the text to avoid duplication
    if ($(el).parents("li, p, td, blockquote").length > 0) return;
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text.length < 15) return;
    const key = text.toLowerCase();
    if (seenBlocks.has(key)) return;
    seenBlocks.add(key);
    blocks.push(text);
  });

  const bodyText = blocks.length > 0
    ? blocks.join("\n")
    : rootEl.text().replace(/\s+/g, " ").trim();

  const combinedParts = [];
  if (metaDescription) combinedParts.push(`META: ${metaDescription}`);
  if (jsonLd.length > 0) combinedParts.push(`STRUCTURED_DATA:\n${jsonLd.join("\n")}`);
  if (bodyText) combinedParts.push(bodyText);
  if (contactHints.emails.length > 0 || contactHints.phones.length > 0) {
    combinedParts.push(
      `CONTACT_HINTS: ${[
        contactHints.emails.length ? `Emails: ${contactHints.emails.join(", ")}` : null,
        contactHints.phones.length ? `Phones: ${contactHints.phones.join(", ")}` : null,
      ]
        .filter(Boolean)
        .join(" | ")}`
    );
  }

  const normalizedText = combinedParts
    .join("\n\n")
    .replace(/<\/?UNTRUSTED_WEBSITE_CONTENT>/gi, "[REMOVED_TAG]")
    .slice(0, maxTextLength)
    .trim();

  const contentHash = crypto
    .createHash("sha256")
    .update(normalizedText || title || pageUrl)
    .digest("hex");

  return {
    sourceUrl: pageUrl,
    title: title || ogTitle || null,
    metaDescription: metaDescription || null,
    ogTitle: ogTitle || null,
    headings,
    jsonLd,
    contactHints,
    text: normalizedText,
    excerpt: normalizedText.slice(0, 420) || null,
    contentHash,
    fetchMethod,
    discoveredLinks,
    // Keep legacy property for backwards compatibility with existing callers/tests
    candidateLinks: discoveredLinks.slice(0, 8),
  };
}

/**
 * Remove repeated paragraph lines that appear on 3+ pages (shared boilerplate/CTAs).
 */
export function deduplicatePagesContent(pages) {
  if (!Array.isArray(pages) || pages.length < 3) return pages;

  const lineCounts = new Map();
  for (const page of pages) {
    const uniqueLines = new Set(
      String(page.text || "")
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length >= 25)
    );
    for (const line of uniqueLines) {
      lineCounts.set(line, (lineCounts.get(line) || 0) + 1);
    }
  }

  const threshold = Math.max(3, Math.ceil(pages.length * 0.6));
  return pages.map((page) => {
    const filtered = String(page.text || "")
      .split("\n")
      .filter((line) => {
        const trimmed = line.trim();
        if (trimmed.length < 25) return true;
        return (lineCounts.get(trimmed) || 0) < threshold;
      })
      .join("\n")
      .trim();
    return {
      ...page,
      text: filtered || page.text,
    };
  });
}
