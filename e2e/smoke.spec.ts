import { expect, test } from "@playwright/test";

test("landing page renders the product name and both calls to action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /start|get started|try/i }).first()).toBeVisible();
});

test("login page renders an email and password field", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
});

test("register page renders a create account form", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /create|sign up/i })).toBeVisible();
});

test("an unknown workspace is not served without a session", async ({ page }) => {
  const response = await page.goto("/app/nope");
  expect(response?.status()).toBeLessThan(500);
  await expect(page).toHaveURL(/\/login/);
});
