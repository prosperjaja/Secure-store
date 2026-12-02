import { defineConfig, devices } from "@playwright/test";

/*
 * Smoke tests (R-37).
 *
 * - `e2e/public.spec.ts` needs no backend: run it against any build.
 * - `e2e/roles.spec.ts` signs in as each role on a seeded backend. Set
 *   E2E_BASE_URL to the app and E2E_<ROLE>_EMAIL / E2E_<ROLE>_PASSWORD for
 *   the roles to cover; a role without credentials is skipped. It only
 *   reads, so it's safe on shared staging.
 *
 * Without E2E_BASE_URL, Playwright starts the production build (run
 * `npm run build` first) on port 3100.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Staging can be slow to answer the first time.
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // PW_CHANNEL=chrome uses the Chrome already installed, instead of
  // downloading Playwright's own browser (`npx playwright install`).
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL },
    },
    {
      name: "phone",
      use: { ...devices["Pixel 7"], channel: process.env.PW_CHANNEL },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run start -- --port 3100",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
