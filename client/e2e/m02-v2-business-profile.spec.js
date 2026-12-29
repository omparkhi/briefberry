import { test, expect } from "@playwright/test";
import { selectedWorkspaceId } from "./workspace.js";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

const runId = Date.now();
const password = `E2eM02!${crypto.randomBytes(6).toString("hex")}`;
const ownerEmail = `m02-e2e-owner-${runId}@example.test`;
const otherEmail = `m02-e2e-other-${runId}@example.test`;
const workspaceA = `M02 E2E Alpha ${runId}`;
const workspaceB = `M02 E2E Beta ${runId}`;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(__dirname, "..", "..", "server");

async function runServerPrisma(script) {
  const { stdout } = await execFileAsync("node", ["--input-type=module", "-e", script], {
    cwd: serverDir,
    encoding: "utf8",
    timeout: 30_000,
  });
  return stdout.trim();
}

async function seedBusinessProfileForOrg(orgId) {
  const script = `
    import prisma from "./src/config/prisma.js";
    import { upsertDraftFromAnalysis } from "./src/modules/business-profile/businessProfile.repository.js";
    await prisma.$connect();
    await upsertDraftFromAnalysis({
      organizationId: ${JSON.stringify(orgId)},
      websiteUrl: "https://www.m02-demo.example/",
      generatedProfile: {
        companyName: "M02 Demo Corp",
        description: "Browser-based smart attendance and workforce platform.",
        productsServices: ["Smart Attendance", "Workforce Analytics"],
        valueProposition: "Zero-hardware check-ins in under 500ms.",
        targetCustomers: "Colleges and multi-branch enterprises",
        targetGeography: "India",
        preferredLanguage: "en",
        messagingTone: "Clear and practical",
        claims: [
          {
            field: "Core Technology",
            value: "Browser-based facial recognition",
            sourceType: "SOURCE",
            confidence: "HIGH",
            sourceUrl: "https://www.m02-demo.example/",
            evidence: "Works on any phone, tablet, or laptop camera.",
          },
          {
            field: "Deployment",
            value: "No hardware installation needed",
            sourceType: "INFERRED",
            confidence: "MEDIUM",
            sourceUrl: "https://www.m02-demo.example/features",
            evidence: "Zero cables, no biometric sensors.",
          },
        ],
      },
      pages: [
        {
          sourceUrl: "https://www.m02-demo.example/",
          title: "M02 Demo Home",
          excerpt: "Works on any phone, tablet, or laptop camera.",
          contentHash: "m02-e2e-hash-1",
          httpStatus: 200,
        },
        {
          sourceUrl: "https://www.m02-demo.example/features",
          title: "M02 Demo Features",
          excerpt: "Zero cables, no biometric sensors.",
          contentHash: "m02-e2e-hash-2",
          httpStatus: 200,
        },
      ],
      analysisMeta: {
        provider: "sarvam",
        model: "sarvam-105b",
        promptVersion: "business-profile-v2",
        crawl: {
          robotsStatus: "loaded",
          isSpaDetected: true,
          discoveredCount: 4,
          fetchedCount: 2,
          renderedCount: 2,
          skippedCount: 2,
          failedCount: 0,
          fetchedPages: [
            { url: "https://www.m02-demo.example/", title: "M02 Demo Home", category: "homepage", fetchMethod: "playwright", textLength: 1400, httpStatus: 200 },
            { url: "https://www.m02-demo.example/features", title: "M02 Demo Features", category: "product", fetchMethod: "playwright", textLength: 920, httpStatus: 200 },
          ],
          skippedPages: [
            { url: "https://www.m02-demo.example/login", reason: "blocked_path" },
          ],
          failedPages: [],
        },
        intelligence: {
          productFeatures: ["Live face detection"],
          buyerPersonas: ["HR Manager"],
          problemsSolved: ["Proxy attendance"],
          differentiators: ["Zero hardware"],
          industriesServed: ["Education"],
          businessModel: "B2B SaaS",
        },
      },
    });
    await prisma.$disconnect();
    console.log("SEEDED_OK");
  `;
  const out = await runServerPrisma(script);
  expect(out).toContain("SEEDED_OK");
}

async function cleanupE2eData() {
  const script = `
    import prisma from "./src/config/prisma.js";
    const emails = ${JSON.stringify([ownerEmail, otherEmail])};
    const orgNames = ${JSON.stringify([workspaceA, workspaceB])};
    const orgs = await prisma.organization.findMany({ where: { name: { in: orgNames } }, select: { id: true } });
    const orgIds = orgs.map((o) => o.id);
    if (orgIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { organizationId: { in: orgIds } } });
      await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    }
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    await prisma.$disconnect();
    console.log("CLEANUP_OK");
  `;
  await runServerPrisma(script);
}

async function openBusinessProfile(page) {
  const heading = page.getByRole("heading", { name: /Business Profile & Website Analysis/i });
  await page.getByRole("navigation").getByRole("button", { name: "Business profile", exact: true }).click();
  await expect(heading).toBeVisible();
}

async function login(page, email, pwd) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator('input[type="password"]').fill(pwd);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });
}

test.describe.serial("M02 v2 Business Profile Browser E2E", () => {
  let orgAId = "";
  let browserErrors = [];

  test.beforeEach(({ page }) => {
    browserErrors = [];
    page.on("pageerror", (err) => browserErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (text.includes("status of 401") || text.includes("status of 403")) return;
        browserErrors.push(`console.error: ${text}`);
      }
    });
  });

  test.afterEach(() => {
    expect(browserErrors, `Unexpected browser errors:\n${browserErrors.join("\n")}`).toEqual([]);
  });

  test.afterAll(async () => {
    await cleanupE2eData();
  });

  test("1. Business profile review displays extracted company info, crawl diagnostics, and claims", async ({ page }) => {
    await page.goto("/signup");
    await page.locator("#signup-first-name").fill("M02");
    await page.locator("#signup-last-name").fill("Owner");
    await page.locator("#signup-email").fill(ownerEmail);
    await page.locator("#signup-workspace").fill(workspaceA);
    await page.locator("#signup-password").fill(password);
    await page.locator('button[type="submit"]').click();

    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });
    await expect(page.getByLabel("Business website")).toBeVisible();
    orgAId = await selectedWorkspaceId(page, workspaceA);
    expect(orgAId).toBeTruthy();

    // Seed realistic AI-extracted draft profile (deterministic, no paid AI call)
    await seedBusinessProfileForOrg(orgAId);

    await page.reload();
    await openBusinessProfile(page);

    await expect(page.getByLabel("Company name")).toHaveValue("M02 Demo Corp");
    await expect(page.getByText("JS SPA Detected")).toBeVisible();
    await expect(page.getByText("Discovered")).toBeVisible();
    await expect(page.getByText("JS Rendered")).toBeVisible();
    await expect(page.getByLabel("Product features (one per line)")).toHaveValue("Live face detection");
    await expect(page.getByLabel("Buyer personas (one per line)")).toHaveValue("HR Manager");
    await expect(page.getByLabel("Problems solved (one per line)")).toHaveValue("Proxy attendance");
    await expect(page.getByLabel("Competitive differentiators (one per line)")).toHaveValue("Zero hardware");
    await expect(page.getByLabel("Industries served (one per line)")).toHaveValue("Education");
    await expect(page.getByLabel("Business model")).toHaveValue("B2B SaaS");
    await expect(page.getByText("Browser-based facial recognition")).toBeVisible();
    await expect(page.getByText("SOURCE", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("HIGH", { exact: true }).first()).toBeVisible();
  });

  test("2. Edit all six intelligence fields, save, reload, and verify persistence", async ({ page }) => {
    await login(page, ownerEmail, password);
    await openBusinessProfile(page);

    await page.getByLabel("Product features (one per line)").fill("Live face detection\nAnti-spoofing liveness");
    await page.getByLabel("Buyer personas (one per line)").fill("HR Manager\nCampus Dean");
    await page.getByLabel("Problems solved (one per line)").fill("Proxy attendance\nManual spreadsheets");
    await page.getByLabel("Competitive differentiators (one per line)").fill("Zero hardware\n500ms browser check-in");
    await page.getByLabel("Industries served (one per line)").fill("Education\nEnterprise");
    await page.getByLabel("Business model").fill("B2B SaaS per seat");

    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft business profile saved.")).toBeVisible();

    await page.reload();
    await openBusinessProfile(page);

    await expect(page.getByLabel("Product features (one per line)")).toHaveValue("Live face detection\nAnti-spoofing liveness");
    await expect(page.getByLabel("Buyer personas (one per line)")).toHaveValue("HR Manager\nCampus Dean");
    await expect(page.getByLabel("Problems solved (one per line)")).toHaveValue("Proxy attendance\nManual spreadsheets");
    await expect(page.getByLabel("Competitive differentiators (one per line)")).toHaveValue("Zero hardware\n500ms browser check-in");
    await expect(page.getByLabel("Industries served (one per line)")).toHaveValue("Education\nEnterprise");
    await expect(page.getByLabel("Business model")).toHaveValue("B2B SaaS per seat");
  });

  test("3. Confirm and edit AI-extracted claim, verify USER_CONFIRMED and preserved original AI value/evidence", async ({ page }) => {
    await login(page, ownerEmail, password);
    await openBusinessProfile(page);

    const claimSection = page.locator("section", { hasText: "Extracted Claims & Evidence" });
    await expect(claimSection).toBeVisible();

    const firstClaim = claimSection.locator("div.py-3").first();
    await firstClaim.getByRole("button", { name: "Edit" }).click();
    await firstClaim.locator("textarea").fill("Browser-based AI facial recognition (confirmed)");
    await firstClaim.getByRole("button", { name: "Done" }).click();

    await expect(firstClaim.getByText("USER_CONFIRMED")).toBeVisible();
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByText("Draft business profile saved.")).toBeVisible();

    await page.reload();
    await openBusinessProfile(page);

    const reloadedClaim = page
      .locator("section", { hasText: "Extracted Claims & Evidence" })
      .locator("div.py-3")
      .first();
    await expect(reloadedClaim.getByText("USER_CONFIRMED")).toBeVisible();
    await expect(reloadedClaim.getByText("Browser-based AI facial recognition (confirmed)")).toBeVisible();
    await expect(reloadedClaim.getByText("Original AI value:")).toBeVisible();
    await expect(reloadedClaim.getByText("Browser-based facial recognition")).toBeVisible();
    await expect(reloadedClaim.getByText("Works on any phone, tablet, or laptop camera.")).toBeVisible();
    await expect(reloadedClaim.getByText("HIGH", { exact: true })).toBeVisible();
  });

  test("4. Approve business profile and verify complete approved context persists after reload", async ({ page }) => {
    await login(page, ownerEmail, password);
    await openBusinessProfile(page);

    await page.getByRole("button", { name: "Approve profile" }).click();
    await page.getByRole("button", { name: "Yes, approve" }).click();
    await expect(page.getByText("Business profile approved and saved as the active AI context.")).toBeVisible();
    await expect(page.getByText(/APPROVED · v/)).toBeVisible();

    await page.reload();
    await openBusinessProfile(page);
    await expect(page.getByText(/APPROVED · v/)).toBeVisible();

    const approvedCtx = await page.evaluate(async (id) => {
      const res = await fetch("/api/v1/business-profile/approved-context", {
        credentials: "include",
        headers: { "X-Organization-Id": id },
      });
      return { status: res.status, body: await res.json() };
    }, orgAId);

    expect(approvedCtx.status).toBe(200);
    const ctx = approvedCtx.body.context;
    expect(ctx.businessModel).toBe("B2B SaaS per seat");
    expect(ctx.productFeatures).toEqual(["Live face detection", "Anti-spoofing liveness"]);
    expect(ctx.buyerPersonas).toEqual(["HR Manager", "Campus Dean"]);
    expect(ctx.problemsSolved).toEqual(["Proxy attendance", "Manual spreadsheets"]);
    expect(ctx.differentiators).toEqual(["Zero hardware", "500ms browser check-in"]);
    expect(ctx.industriesServed).toEqual(["Education", "Enterprise"]);
    expect(ctx.claims[0].sourceType).toBe("USER_CONFIRMED");
    expect(ctx.claims[0].userConfirmed).toBe(true);
    expect(ctx.claims[0].originalAiValue).toBe("Browser-based facial recognition");
    expect(ctx.sources).toHaveLength(2);
    expect(ctx.analysisMeta.crawl.renderedCount).toBe(2);
  });

  test("5. Cross-tenant isolation: another org user cannot access Org A business profile or approved context", async ({ browser }) => {
    const otherCtx = await browser.newContext();
    const otherPage = await otherCtx.newPage();

    try {
      await otherPage.goto("/signup");
      await otherPage.locator("#signup-first-name").fill("M02");
      await otherPage.locator("#signup-last-name").fill("Other");
      await otherPage.locator("#signup-email").fill(otherEmail);
      await otherPage.locator("#signup-workspace").fill(workspaceB);
      await otherPage.locator("#signup-password").fill(password);
      await otherPage.locator('button[type="submit"]').click();
      await expect(otherPage.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });

      await otherPage.locator('button[aria-haspopup="listbox"]').click();
      const switcherText = await otherPage.getByRole("listbox").textContent();
      expect(switcherText).toContain(workspaceB);
      expect(switcherText).not.toContain(workspaceA);

      const profileProbe = await otherPage.evaluate(async (id) => {
        const res = await fetch("/api/v1/business-profile", {
          credentials: "include",
          headers: { "X-Organization-Id": id },
        });
        return res.status;
      }, orgAId);
      expect(profileProbe).toBe(403);

      const contextProbe = await otherPage.evaluate(async (id) => {
        const res = await fetch("/api/v1/business-profile/approved-context", {
          credentials: "include",
          headers: { "X-Organization-Id": id },
        });
        return res.status;
      }, orgAId);
      expect(contextProbe).toBe(403);
    } finally {
      await otherCtx.close();
    }
  });
});
