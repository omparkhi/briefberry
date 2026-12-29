import { expect } from "@playwright/test";

export async function selectedWorkspaceId(page, name) {
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(name);
  const response = await page.request.get("/api/v1/auth/me");
  expect(response.ok()).toBeTruthy();
  const { organizations } = await response.json();
  const workspace = organizations.find((org) => org.name === name);
  expect(workspace?.id).toBeTruthy();
  return workspace.id;
}
