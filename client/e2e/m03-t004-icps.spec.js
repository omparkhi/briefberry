import { test, expect } from "@playwright/test";
import { selectedWorkspaceId } from "./workspace.js";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(__dirname, "..", "..", "server");

const runId = Date.now();
const password = `E2eM03!${crypto.randomBytes(6).toString("hex")}`;
const ownerEmail = `m03-e2e-owner-${runId}@example.test`;
const otherEmail = `m03-e2e-other-${runId}@example.test`;
const workspaceA = `M03 E2E Alpha ${runId}`;
const workspaceB = `M03 E2E Beta ${runId}`;

async function cleanupE2eData() {
  const script = `
    import prisma from "./src/config/prisma.js";
    await prisma.$connect();
    const orgs = await prisma.organization.findMany({ where: { name: { in: ${JSON.stringify([workspaceA, workspaceB])} } }, select: { id: true } });
    const orgIds = orgs.map((o) => o.id);
    if (orgIds.length > 0) {
      await prisma.icpProfile.updateMany({ where: { organizationId: { in: orgIds } }, data: { activeVersionId: null } });
      await prisma.auditLog.deleteMany({ where: { organizationId: { in: orgIds } } });
      await prisma.organization.deleteMany({ where: { id: { in: orgIds } } });
    }
    await prisma.user.deleteMany({ where: { email: { in: ${JSON.stringify([ownerEmail, otherEmail])} } } });
    await prisma.$disconnect();
  `;
  await execFileAsync("node", ["--input-type=module", "-e", script], {
    cwd: serverDir,
    encoding: "utf8",
    timeout: 30_000,
  });
}

async function openIcpsTab(page) {
  const navBtn = page.getByRole("button", { name: "ICPs", exact: true });
  const heading = page.getByRole("heading", { name: /Ideal Customer Profiles/i });

  await navBtn.click();
  await expect(heading).toBeVisible();
}

async function login(page, email, pwd) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email);
  await page.locator('input[type="password"]').fill(pwd);
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });
}

test.describe.serial("M03-T004 ICP Editor & Provider Filter Mapping E2E", () => {
  let orgAId = "";
  let browserErrors = [];

  test.beforeEach(({ page }) => {
    browserErrors = [];
    page.on("pageerror", (err) => browserErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (text.includes("status of 401") || text.includes("status of 403") || text.includes("status of 404")) {
          return;
        }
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

  test("1. Create manual ICP, verify list rendering, and open editor", async ({ page }) => {
    await page.goto("/signup");
    await page.locator("#signup-first-name").fill("M03");
    await page.locator("#signup-last-name").fill("Owner");
    await page.locator("#signup-email").fill(ownerEmail);
    await page.locator("#signup-workspace").fill(workspaceA);
    await page.locator("#signup-password").fill(password);
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });
    await expect(page.getByLabel("Business website")).toBeVisible();
    orgAId = await selectedWorkspaceId(page, workspaceA);

    await openIcpsTab(page);
    await expect(page.getByText(/No ICP profiles found/i)).toBeVisible();

    await page.getByRole("button", { name: "+ New ICP" }).click();
    await page.locator("#icp-create-name").fill("Colleges India");
    await page.locator("#icp-create-industries").fill("Education");
    await page.locator("#icp-create-desc").fill("Higher-ed colleges eliminating proxy attendance");
    await page.locator("#icp-create-geo").fill("India");
    await page.locator("#icp-create-titles").fill("Campus Dean\nHR Manager");
    await page.getByRole("button", { name: "Create ICP" }).click();

    await expect(page.getByText(/Created ICP "Colleges India"/i)).toBeVisible();
    await expect(page.locator("#icp-edit-name")).toHaveValue("Colleges India");
    await expect(page.getByText("MANUAL").first()).toBeVisible();
    await expect(page.getByText("DRAFT").first()).toBeVisible();
  });

  test("2. Edit ICP to create v2, inspect immutable v1 snapshot, and check provider filter mapping", async ({ page }) => {
    await login(page, ownerEmail, password);
    await openIcpsTab(page);

    await page.getByRole("button", { name: "Open" }).first().click();
    await expect(page.locator("#icp-edit-name")).toHaveValue("Colleges India");

    await page.locator("#icp-edit-companySizes").fill("51-500");
    await page.locator("#icp-edit-exclusions").fill("Solo tutors");
    await page.locator("#icp-edit-signals").fill("Hiring admin staff");
    await page.locator("#icp-edit-note").fill("Added size, exclusions, signals");
    await page.getByRole("button", { name: "Save new version" }).click();

    await expect(page.getByText("Saved new immutable version v2.")).toBeVisible();

    // Version History shows v2 and v1 and lets user inspect v1 immutable snapshot
    await page.getByRole("button", { name: /Version History/i }).click();
    await expect(page.getByText("Added size, exclusions, signals")).toBeVisible();
    await page.getByRole("button", { name: "Inspect snapshot" }).last().click();
    await expect(page.getByText("Immutable Snapshot — v1")).toBeVisible();
    await expect(page.locator("pre")).toContainText("Colleges India");

    // Provider Filter Mapping transparently discloses no provider configured + unsupported filters
    await page.getByRole("button", { name: "Provider Filter Mapping" }).click();
    await expect(page.getByText(/No discovery provider configured/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Future Canonical Filters/i })).toBeVisible();
    await expect(page.getByText("Exclusions", { exact: true })).toBeVisible();
    await expect(page.getByText("Buying signals", { exact: true })).toBeVisible();
  });

  test("3. Explicit activation confirmation activates v2 and persists after reload", async ({ page }) => {
    await login(page, ownerEmail, password);
    await openIcpsTab(page);

    await page.getByRole("button", { name: "Open" }).first().click();
    await page.getByRole("button", { name: "Activate v2" }).click();
    await page.getByRole("button", { name: "Confirm activate" }).click();
    await expect(page.getByText(/Activated "Colleges India" using immutable version v2/i)).toBeVisible();

    await page.reload();
    await openIcpsTab(page);
    await expect(page.getByText("ACTIVE").first()).toBeVisible();
    await expect(page.getByText(/Active: v2/i)).toBeVisible();
  });

  test("4. Cross-tenant isolation: another org user cannot access Org A ICPs", async ({ browser }) => {
    const otherCtx = await browser.newContext();
    const otherPage = await otherCtx.newPage();
    try {
      await otherPage.goto("/signup");
      await otherPage.locator("#signup-first-name").fill("M03");
      await otherPage.locator("#signup-last-name").fill("Other");
      await otherPage.locator("#signup-email").fill(otherEmail);
      await otherPage.locator("#signup-workspace").fill(workspaceB);
      await otherPage.locator("#signup-password").fill(password);
      await otherPage.locator('button[type="submit"]').click();
      await expect(otherPage.getByRole("button", { name: "Sign out" })).toBeVisible({ timeout: 25_000 });

      const probe = await otherPage.evaluate(async (id) => {
        const res = await fetch("/api/v1/icps", {
          credentials: "include",
          headers: { "X-Organization-Id": id },
        });
        return res.status;
      }, orgAId);
      expect(probe).toBe(403);
    } finally {
      await otherCtx.close();
    }
  });
});
