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

export async function openWorkspaceSwitcher(page) {
  const trigger = page.locator('button[aria-haspopup="listbox"]');
  await expect(trigger).toBeVisible();
  const listbox = page.getByRole("listbox");
  if (!(await listbox.isVisible().catch(() => false))) {
    await trigger.click();
  }
  await expect(listbox).toBeVisible();
  return listbox;
}

export async function selectWorkspaceByName(page, name) {
  const listbox = await openWorkspaceSwitcher(page);
  const option = listbox.getByRole("option", { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });
  await option.click();
  await expect(page.locator('button[aria-haspopup="listbox"]')).toContainText(name);
}

export async function openNewWorkspaceForm(page) {
  const listbox = await openWorkspaceSwitcher(page);
  await listbox.getByRole("button", { name: /New workspace/i }).click();
}

export async function getWorkspaceSwitcherText(page) {
  const listbox = await openWorkspaceSwitcher(page);
  const text = (await listbox.textContent()) || "";
  await page.locator('button[aria-haspopup="listbox"]').click();
  return text;
}
