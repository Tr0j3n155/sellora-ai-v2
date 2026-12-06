import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    ...(process.env.DATABASE_URL
      ? []
      : [
          {
            command: "npx tsx scripts/dev-db.ts",
            port: 5433,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
          },
        ]),
    {
    command: `npm run build && ./node_modules/.bin/next start --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      SESSION_SECRET: "e2e-session-secret-that-is-long-enough-to-pass",
      DATABASE_URL: process.env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5433/postgres",
      DIRECT_DATABASE_URL: process.env.DIRECT_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5433/postgres",
      NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${PORT}`,
    },
    },
  ],
});
