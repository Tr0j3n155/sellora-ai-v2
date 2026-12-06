import { expect, test } from "@playwright/test";

const email = `e2e-${Date.now()}@example.com`;

// Blocked: registration through the UI against the PGlite socket server does not complete yet,
// so this stays marked fixme rather than passing on a technicality.
test.fixme("a new account can register, land in its workspace and browse the modules", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel(/your name/i).fill("E2E Owner");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("correct-horse-battery");
  await page.getByLabel(/workspace/i).fill("E2E Studio");
  await page.getByRole("button", { name: /create/i }).click();

  await page.waitForURL(/\/app\/e2e-studio/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /overview/i }).first()).toBeVisible();

  for (const path of ["products", "orders", "calendar", "inbox", "team", "settings"]) {
    await page.goto(`/app/e2e-studio/${path}`);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Application error");
  }
});
