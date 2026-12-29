import { test, expect } from "@playwright/test";
import { Buffer } from "node:buffer";

// Run after npm run build. No real account, database, queue or AI requests.
async function openWorkspace(page, { failFirst = false } = {}) {
  const requests = [];
  const jobs = new Map();
  await page.route("**/*", async (route) => {
    const request = route.request();
    const { hostname, pathname } = new URL(request.url());
    if (hostname !== "briefberry.test") return route.abort();
    const org = request.headers()["x-organization-id"];
    if (pathname === "/api/v1/auth/me") {
      return route.fulfill({ json: {
        user: { id: "owner", name: "Owner" },
        organizations: ["Alpha", "Beta"].map((name) => ({ id: name, name, role: "OWNER" })),
      } });
    }
    if (pathname === "/api/v1/business-profile") {
      return route.fulfill({ json: { hasApprovedContext: false, latestAnalysisJob: jobs.get(org) } });
    }
    if (pathname === "/api/v1/business-profile/analyze") {
      requests.push([org, request.method(), request.postDataJSON()]);
      if (failFirst && requests.length === 1) {
        return route.fulfill({ status: 503, json: { message: "Queue unavailable" } });
      }
      const job = { status: "QUEUED", websiteUrl: request.postDataJSON().websiteUrl };
      jobs.set(org, job);
      return route.fulfill({ status: 202, json: { job } });
    }
    if (pathname.startsWith("/api/")) return route.abort();
    return route.fulfill({ path: pathname.startsWith("/assets/") ? "dist" + pathname : "dist/index.html" });
  });
  await page.goto("https://briefberry.test/workspace", { waitUntil: "domcontentloaded" });
  return requests;
}

test("validate, drop, remove, retry and submit only confirmed references", async ({ page }) => {
  const requests = await openWorkspace(page);
  const uploads = [];
  await page.route("**/business-profile/documents", async (route) => {
    const req = route.request();
    uploads.push([req.headers()["x-organization-id"], req.headers()["x-file-name"]]);
    if (uploads.length === 2) return route.fulfill({ status: 422, json: { error: { message: "Try again" } } });
    await route.fulfill({ status: 201, json: { success: true, document: { id: String(uploads.length).repeat(64) } } });
  });
  await page.getByLabel("Business website").fill("example.com");
  await page.getByLabel("Business website").press("Enter");
  const dialog = page.getByRole("dialog");
  const picker = dialog.locator('input[type="file"]');
  const file = { name: "about.txt", mimeType: "text/plain", buffer: Buffer.from("Company") };
  await picker.setInputFiles({ ...file, name: "bad.exe" });
  await expect(dialog.getByRole("alert")).toContainText("nonempty");
  await picker.setInputFiles(file);
  await picker.setInputFiles(file);
  await expect(dialog.getByRole("alert")).toContainText("already selected");
  await dialog.getByRole("button", { name: "Remove about.txt" }).click();
  await picker.setInputFiles(file);
  await dialog.getByText("Click or drag files to upload").evaluate((node) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["Services"], "services.txt"));
    node.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer }));
  });
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Try again");
  expect(requests).toHaveLength(0);
  await dialog.getByRole("button", { name: "Retry upload" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("QUEUED", { exact: true })).toBeVisible();
  expect(uploads).toEqual([["Alpha", "about.txt"], ["Alpha", "services.txt"], ["Alpha", "services.txt"]]);
  expect(requests).toEqual([["Alpha", "POST", {
    websiteUrl: "https://example.com", documentIds: ["1".repeat(64), "3".repeat(64)],
  }]]);
});

test("partial scans require explicit acceptance before analysis", async ({ page }) => {
  const requests = await openWorkspace(page);
  const id = "a".repeat(64);
  await page.route("**/business-profile/documents", (route) => route.fulfill({
    status: 200, contentType: "application/x-ndjson",
    body: [
      { readingPage: 1 },
      { success: true, document: { id, partial: true, issues: [{ page: 2, issue: "low confidence" }] } },
    ].map((event) => JSON.stringify(event)).join("\n") + "\n",
  }));
  await page.getByLabel("Business website").fill("example.com");
  await page.getByLabel("Business website").press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "scan.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-fixture"),
  });
  const proceed = dialog.getByRole("button", { name: "Continue" });
  await proceed.click();
  await expect(dialog.getByRole("alert")).toContainText("Page 2");
  await expect(proceed).toBeDisabled();
  await expect(dialog.getByText(/Document ready/)).toHaveCount(0);
  expect(requests).toHaveLength(0);
  await dialog.getByRole("checkbox", { name: "Use the available text only" }).check();
  await expect(dialog.getByText(/Document ready/)).toBeVisible();
  await proceed.click();
  await expect(page.getByText("QUEUED", { exact: true })).toBeVisible();
  expect(requests).toEqual([["Alpha", "POST", {
    websiteUrl: "https://example.com", documentIds: [id], acceptedPartialIds: [id],
  }]]);
});

test("discarding a selection requires confirmation", async ({ page }) => {
  const requests = await openWorkspace(page);
  await page.getByLabel("Business website").fill("example.com");
  await page.getByLabel("Business website").press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "about.txt", mimeType: "text/plain", buffer: Buffer.from("Example"),
  });
  page.once("dialog", (prompt) => prompt.dismiss());
  await page.keyboard.press("Escape");
  await expect(dialog.getByText("about.txt")).toBeVisible();
  expect(requests).toHaveLength(0);
  page.once("dialog", (prompt) => prompt.accept());
  await dialog.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByText("QUEUED", { exact: true })).toBeVisible();
  expect(requests).toEqual([["Alpha", "POST", { websiteUrl: "https://example.com" }]]);
});

for (const action of ["Skip for now", "Continue", "Close and analyze website", "Escape"]) {
  test(action + " starts one website analysis only after the decision", async ({ page }) => {
    const mobile = action === "Continue";
    if (mobile) await page.setViewportSize({ width: 375, height: 720 });
    await page.emulateMedia({ reducedMotion: mobile ? "reduce" : "no-preference" });
    const requests = await openWorkspace(page);
    const input = page.getByLabel("Business website");
    const submit = page.getByRole("button", { name: "Analyze website", exact: true });
    await expect(submit).toBeDisabled();
    for (const value of ["invalid", "ftp://example.com", "https://user@example.com", "https://"]) {
      await input.fill(value);
      await input.press("Enter");
      await expect(submit).toBeDisabled();
    }
    await input.fill("example.com");
    if (mobile) await submit.click();
    else await input.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Click or drag files to upload");
    await expect(input).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
    const url = page.getByText("https://example.com", { exact: true });
    await expect(url).toBeVisible();
    const message = await url.boundingBox();
    const main = await page.locator("main").boundingBox();
    expect(message.x + message.width).toBeGreaterThan(main.x + main.width / 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    expect(requests).toHaveLength(0);
    if (action === "Escape") await page.keyboard.press("Escape");
    else await dialog.getByRole("button", { name: action }).evaluate((button) => {
      button.click();
      button.click();
    });
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Analyzing your website/ })).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /Analyzing your website/ })).toBeVisible();
    expect(requests).toEqual([["Alpha", "POST", { websiteUrl: "https://example.com" }]]);
  });
}

test("pending decision survives reload and supports explicit retry", async ({ page }) => {
  const requests = await openWorkspace(page, { failFirst: true });
  await page.getByLabel("Business website").fill("example.com");
  await page.getByLabel("Business website").press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(requests).toHaveLength(0);
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByRole("alert")).toContainText("Queue unavailable");
  expect(requests).toHaveLength(1);
  await page.getByRole("button", { name: "Retry analysis" }).click();
  await expect(page.getByText("QUEUED", { exact: true })).toBeVisible();
  expect(requests).toHaveLength(2);
});

test("workspace switch clears input and manual review bypasses analysis", async ({ page }) => {
  const requests = await openWorkspace(page);
  await page.getByLabel("Business website").fill("alpha.example");
  await page.locator('button[aria-haspopup="listbox"]').click();
  await page.getByRole("option", { name: "Beta" }).click();
  await expect(page.getByLabel("Business website")).toHaveValue("");
  await page.getByRole("button", { name: "I don't have a website" }).click();
  await expect(page.locator("#onb-review-name")).toHaveValue("Beta");
  expect(requests).toHaveLength(0);
});
