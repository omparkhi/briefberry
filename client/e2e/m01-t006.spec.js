import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import {
  getWorkspaceSwitcherText,
  openNewWorkspaceForm,
  selectedWorkspaceId,
  selectWorkspaceByName,
} from "./workspace.js";

const runId = Date.now();
const ownerEmail = `e2e-owner-${runId}@example.test`;
const memberEmail = `e2e-member-${runId}@example.test`;
const testPassword = "E2eStrongPassword123!";
const workspaceA = `E2E Alpha ${runId}`;
const workspaceB = `E2E Beta ${runId}`;

// Persist only non-secret identifiers so cleanup script can remove E2E rows from PostgreSQL
const cleanupManifestPath = path.resolve("./e2e/.last-run-ids.json");
fs.writeFileSync(
  cleanupManifestPath,
  JSON.stringify(
    {
      emails: [ownerEmail, memberEmail],
      orgNames: [workspaceA, workspaceB],
    },
    null,
    2
  )
);

test.describe.serial("M01-T006 Auth & Workspace Browser E2E", () => {
  let browserErrors = [];
  let inviteUrl = "";
  let orgAId = "";

  test.beforeEach(({ page }) => {
    browserErrors = [];
    page.on("pageerror", (err) => browserErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore expected 401 from initial unauthenticated /auth/me probe or explicit 403 negative test
        if (
          text.includes("status of 401") ||
          text.includes("status of 403")
        ) {
          return;
        }
        browserErrors.push(`console.error: ${text}`);
      }
    });
  });

  test.afterEach(() => {
    expect(browserErrors, `Unexpected browser errors:\n${browserErrors.join("\n")}`).toEqual([]);
  });

  test("1. Unauthenticated visitors are blocked from protected workspace pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);

    await page.goto("/accept-invite?token=placeholder");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("2. Register new user, confirm login and initial workspace creation", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: "Create account" })).toBeVisible();

    await page.getByLabel("Full name").fill("E2E Owner");
    await page.getByLabel("Workspace name (optional)").fill(workspaceA);
    await page.getByLabel("Work email").fill(ownerEmail);
    await page.getByLabel("Password (min 8 chars)").fill(testPassword);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();
    await expect(page.getByLabel("Workspace name")).toHaveValue(workspaceA);
    await expect(page.getByText("OWNER", { exact: true }).first()).toBeVisible();

    // Verify no tokens are stored in localStorage or sessionStorage
    const storageCheck = await page.evaluate(() => ({
      localKeys: Object.keys(localStorage),
      sessionKeys: Object.keys(sessionStorage),
    }));
    expect(storageCheck.localKeys).toEqual([]);
    expect(storageCheck.sessionKeys).toEqual([]);

    // Capture Org A ID for negative authorization assertion later
    orgAId = await selectedWorkspaceId(page, workspaceA);
    expect(orgAId).toBeTruthy();
  });

  test("3. Refresh page and confirm authenticated session remains valid", async ({ page }) => {
    // Log in with the newly registered owner account
    await page.goto("/login");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();
    await expect(page.getByLabel("Workspace name")).toHaveValue(workspaceA);
    await expect(page.getByText("OWNER", { exact: true }).first()).toBeVisible();
  });

  test("4. Create another workspace and switch between workspaces", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

    await openNewWorkspaceForm(page);
    await page.getByPlaceholder("Workspace name (e.g., Acme Sales)").fill(workspaceB);
    await page.getByRole("button", { name: "Create", exact: true }).click();

    await expect(page.getByLabel("Workspace name")).toHaveValue(workspaceB);

    // Switch back to Workspace A
    await selectWorkspaceByName(page, workspaceA);
    await expect(page.getByLabel("Workspace name")).toHaveValue(workspaceA);
  });

  test("5. Invite second user and accept invitation in isolated browser context", async ({ page, browser }) => {
    // Owner creates invitation for memberEmail on Workspace A
    await page.goto("/login");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

    await selectWorkspaceByName(page, workspaceA);
    await page.getByRole("button", { name: "Invitations" }).click();
    await expect(page.getByRole("heading", { name: "Invitations" })).toBeVisible();

    await page.getByPlaceholder("teammate@company.com").fill(memberEmail);
    await page.getByRole("button", { name: "Send invite" }).click();

    const inviteCode = page.locator(".alert-info code");
    await expect(inviteCode).toBeVisible();
    inviteUrl = (await inviteCode.textContent())?.trim() || "";
    expect(inviteUrl).toContain("/accept-invite?token=");

    // Second user registers & accepts invite in a fresh isolated context
    const memberCtx = await browser.newContext();
    const memberPage = await memberCtx.newPage();
    const memberErrors = [];
    memberPage.on("pageerror", (err) => memberErrors.push(err.message));

    try {
      await memberPage.goto("/register");
      await memberPage.getByLabel("Full name").fill("E2E Member");
      await memberPage.getByLabel("Work email").fill(memberEmail);
      await memberPage.getByLabel("Password (min 8 chars)").fill(testPassword);
      await memberPage.getByRole("button", { name: "Create account" }).click();
      await expect(memberPage.getByRole("heading", { name: "Create a workspace" })).toBeVisible();

      const invitePath = new URL(inviteUrl).pathname + new URL(inviteUrl).search;
      await memberPage.goto(invitePath);
      await memberPage.getByRole("button", { name: "Accept invitation" }).click();
      await expect(memberPage.getByText("Invitation accepted!")).toBeVisible();
      await expect(memberPage.getByRole("heading", { name: "Workspace settings" })).toBeVisible();
      await expect(memberPage.getByText("MEMBER", { exact: true }).first()).toBeVisible();

      // Journey 7: MEMBER cannot access Invitations / Audit tabs or mutate org settings
      await expect(memberPage.getByRole("button", { name: "Invitations" })).toHaveCount(0);
      await expect(memberPage.getByRole("button", { name: "Audit log" })).toHaveCount(0);
      await expect(memberPage.getByLabel("Workspace name")).toBeDisabled();
      await expect(memberPage.getByRole("button", { name: "Save changes" })).toHaveCount(0);

      // Verify server-side enforcement (direct API mutation from MEMBER session -> 403)
      const forbiddenStatus = await memberPage.evaluate(async (id) => {
        const res = await fetch(`/api/v1/organizations/${id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Unauthorized Rename" }),
        });
        return res.status;
      }, orgAId);
      expect(forbiddenStatus).toBe(403);

      expect(memberErrors).toEqual([]);
    } finally {
      await memberCtx.close();
    }
  });

  test("6. Verify member listing and role management", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

    await selectWorkspaceByName(page, workspaceA);
    await page.getByRole("button", { name: "Members & roles" }).click();
    await expect(page.getByRole("heading", { name: "Members & roles" })).toBeVisible();

    await expect(page.getByRole("table").getByText(ownerEmail)).toBeVisible();
    const memberRow = page.locator("tr", { hasText: memberEmail });
    await expect(memberRow).toBeVisible();

    const roleSelect = memberRow.locator("select");
    await expect(roleSelect).toHaveValue("MEMBER");
    await roleSelect.selectOption("ADMIN");
    await expect(page.getByText("Member role updated.")).toBeVisible();

    // Reload and confirm role persisted in PostgreSQL
    await page.reload();
    await selectWorkspaceByName(page, workspaceA);
    await page.getByRole("button", { name: "Members & roles" }).click();
    await expect(page.locator("tr", { hasText: memberEmail }).locator("select")).toHaveValue("ADMIN");
  });

  test("7. Unauthorized user cannot access Workspace B settings or members", async ({ browser }) => {
    const memberCtx = await browser.newContext();
    const memberPage = await memberCtx.newPage();

    try {
      await memberPage.goto("/login");
      await memberPage.getByLabel("Email").fill(memberEmail);
      await memberPage.getByLabel("Password").fill(testPassword);
      await memberPage.getByRole("button", { name: "Sign in" }).click();
      await expect(memberPage.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

      // Workspace B must NOT appear in member's switcher
      const optionsText = await getWorkspaceSwitcherText(memberPage);
      expect(optionsText).toContain(workspaceA);
      expect(optionsText).not.toContain(workspaceB);
    } finally {
      await memberCtx.close();
    }
  });

  test("8. Log out and verify protected pages are inaccessible", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ownerEmail);
    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Workspace settings" })).toHaveCount(0);
  });
});
