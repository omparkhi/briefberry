import { describe, it, expect, vi } from "vitest";
import {
  detectSpaShell,
  scoreBusinessUrl,
  classifySkippedPath,
  normalizeCrawlUrl,
  deduplicatePagesContent,
  extractReadableContent,
} from "../src/modules/business-profile/htmlExtractor.js";
import { crawlWebsite } from "../src/modules/business-profile/crawler.js";

describe("Website Intelligence Crawler & SPA Detector (M02 Upgrade)", () => {
  it("detects JS-rendered React SPA shells with minimal HTML and root container", () => {
    const spaHtml = `
      <!doctype html>
      <html>
        <head><title>Attendify</title></head>
        <body>
          <div id="root"></div>
          <script type="module" src="/assets/index.js"></script>
        </body>
      </html>
    `;
    const check = detectSpaShell(spaHtml);
    expect(check.isSpa).toBe(true);
    expect(check.reason).toBe("spa_root_empty_body");
  });

  it("does not flag content-rich static HTML pages as SPA shells", () => {
    const longParagraph = "Briefberry helps B2B revenue teams discover high-intent buyers automatically across channels. ".repeat(12);
    const staticHtml = `
      <html>
        <head><title>Briefberry</title></head>
        <body>
          <main><h1>AI Sales &amp; Marketing Agent</h1><p>${longParagraph}</p></main>
        </body>
      </html>
    `;
    const check = detectSpaShell(staticHtml);
    expect(check.isSpa).toBe(false);
  });

  it("scores business-relevant URLs higher and skips auth/cart/search paths", () => {
    expect(scoreBusinessUrl("https://acme.com/pricing").score).toBeGreaterThan(
      scoreBusinessUrl("https://acme.com/random-page").score
    );
    expect(scoreBusinessUrl("https://acme.com/products").category).toBe("product");
    expect(classifySkippedPath("https://acme.com/login")).toBeTruthy();
    expect(classifySkippedPath("https://acme.com/cart")).toBeTruthy();
    expect(classifySkippedPath("https://acme.com/pricing")).toBeNull();
  });

  it("normalizes trailing slashes, hash fragments, and utm params", () => {
    expect(normalizeCrawlUrl("https://acme.com/about/?utm_source=x#team")).toBe(
      "https://acme.com/about"
    );
    expect(normalizeCrawlUrl("https://acme.com/")).toBe("https://acme.com/");
  });

  it("deduplicates repeated boilerplate paragraphs across 3+ crawled pages", () => {
    const repeated = "All rights reserved globally by Acme Enterprise Corporation Inc for every product.";
    const pages = [
      { sourceUrl: "https://acme.com/", text: `Welcome to Acme platform.\n${repeated}` },
      { sourceUrl: "https://acme.com/about", text: `About our founding team.\n${repeated}` },
      { sourceUrl: "https://acme.com/pricing", text: `Simple transparent plans.\n${repeated}` },
    ];
    const deduped = deduplicatePagesContent(pages);
    expect(deduped[0].text).toContain("Welcome to Acme platform.");
    expect(deduped[1].text).toContain("About our founding team.");
    expect(deduped[2].text).toContain("Simple transparent plans.");
    expect(deduped[0].text).not.toContain(repeated);
    expect(deduped[1].text).not.toContain(repeated);
  });

  it("extracts JSON-LD structured data and contact hints before stripping footers", () => {
    const html = `
      <html>
        <head>
          <title>Acme Corp</title>
          <meta property="og:description" content="Enterprise workforce software" />
          <script type="application/ld+json">
            {"@type":"Organization","name":"Acme Corp","description":"Workforce automation platform"}
          </script>
        </head>
        <body>
          <main><h1>Smart Workforce Management</h1><p>Track teams effortlessly.</p></main>
          <div class="cookie-banner">We use cookies accept all</div>
          <footer>Contact hello@acme-corp.io</footer>
        </body>
      </html>
    `;
    const extracted = extractReadableContent(html, "https://acme-corp.io/");
    expect(extracted.text).toContain("Enterprise workforce software");
    expect(extracted.text).toContain("Workforce automation platform");
    expect(extracted.text).toContain("hello@acme-corp.io");
    expect(extracted.text).not.toContain("We use cookies");
  });

  it("crawler respects robots.txt disallow, discovers sitemap URLs, and invokes Playwright only for SPA shells", async () => {
    const fetchPageFn = vi.fn(async (url) => {
      if (url.endsWith("/robots.txt")) {
        return {
          finalUrl: url,
          statusCode: 200,
          html: "User-agent: *\nDisallow: /private\nSitemap: https://spa.example.com/sitemap.xml",
        };
      }
      if (url.endsWith("/sitemap.xml")) {
        return {
          finalUrl: url,
          statusCode: 200,
          html: `
            <urlset>
              <url><loc>https://spa.example.com/about</loc></url>
              <url><loc>https://spa.example.com/private/secret</loc></url>
            </urlset>
          `,
        };
      }
      if (url === "https://spa.example.com/") {
        return {
          finalUrl: url,
          statusCode: 200,
          html: `<html><head><title>SPA</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`,
        };
      }
      return {
        finalUrl: url,
        statusCode: 200,
        html: `<html><head><title>About</title></head><body><main><h1>About Acme</h1><p>${"We build reliable SaaS automation tools for modern sales teams. ".repeat(8)}</p></main></body></html>`,
      };
    });

    const renderPage = vi.fn(async (url) => ({
      finalUrl: url,
      statusCode: 200,
      html: `<html><head><title>SPA Rendered</title></head><body><main><h1>Rendered Product Page</h1><p>${"Real rendered product information for businesses worldwide. ".repeat(8)}</p></main></body></html>`,
    }));
    const close = vi.fn(async () => {});
    const browserSessionFactory = vi.fn(async () => ({ renderPage, close }));

    const result = await crawlWebsite("https://spa.example.com/", {
      maxPages: 4,
      concurrency: 2,
      enableBrowserFallback: true,
      fetchPageFn,
      browserSessionFactory,
    });

    expect(result.robotsStatus).toBe("loaded");
    expect(result.isSpaDetected).toBe(true);
    expect(result.renderedPages).toBe(1);
    expect(browserSessionFactory).toHaveBeenCalledTimes(1);
    expect(renderPage).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(result.pages.some((p) => p.sourceUrl === "https://spa.example.com/about")).toBe(true);
    expect(result.skippedPages.some((s) => s.url.includes("/private/secret") && s.reason === "robots_disallowed")).toBe(true);
    expect(result.fetchedPages.find((p) => p.url === "https://spa.example.com/")?.fetchMethod).toBe("playwright");
    expect(result.fetchedPages.find((p) => p.url === "https://spa.example.com/about")?.fetchMethod).toBe("http");
  });
});
