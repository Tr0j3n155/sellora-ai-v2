import { expect, test } from "@playwright/test";

// Runs in CI against the Postgres service container (see .github/workflows/ci.yml).
// Locally it stays skipped unless a real database is provided, because registration through the
// embedded PGlite socket server does not complete yet.
const hasDatabase = Boolean(process.env.DATABASE_URL);

test.skip(!hasDatabase, "needs a Postgres service container");

test("a new account can register, land in its workspace and browse the modules", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel(/your name/i).fill("E2E Owner");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill("correct-horse-battery");
  await page.getByLabel(/workspace/i).fill("E2E Studio");
  await page.getByRole("button", { name: /create/i }).click();

  await page.waitForURL(/\/app\/e2e-studio/, { timeout: 30_000 });
  const slug = new URL(page.url()).pathname.split("/")[2];
  expect(slug).toBeTruthy();
  await expect(page.getByRole("heading", { name: /overview/i }).first()).toBeVisible();

  for (const path of ["products", "orders", "calendar", "inbox", "team", "settings"]) {
    await page.goto(`/app/${slug}/${path}`);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Application error");
  }
});
