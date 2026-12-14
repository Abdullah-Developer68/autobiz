// Playwright end-to-end config (Chromium only). Starts the API and web app unless already running.
// Ports come from env so parallel checkouts do not clash: E2E_API_PORT (4000), E2E_WEB_PORT (3000).
import { defineConfig, devices } from "@playwright/test";

const apiPort = Number(process.env.E2E_API_PORT ?? 4000);
const webPort = Number(process.env.E2E_WEB_PORT ?? 3000);
const apiUrl = process.env.E2E_API_URL ?? `http://localhost:${apiPort}`;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${webPort}`;
const isCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e/tests",
  globalTeardown: "./e2e/support/global-teardown.ts",
  outputDir: "./test-results",
  fullyParallel: false,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: isCi ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Set E2E_SKIP_WEBSERVER=1 to test against servers you started yourself.
  webServer: process.env.E2E_SKIP_WEBSERVER
    ? undefined
    : [
        {
          name: "api",
          command: "pnpm --filter @autobiz/api exec tsx src/server.ts",
          url: `${apiUrl}/api/health`,
          reuseExistingServer: !isCi,
          timeout: 120_000,
          env: {
            PORT: String(apiPort),
            API_PUBLIC_URL: apiUrl,
            BETTER_AUTH_URL: apiUrl,
            WEB_ORIGIN: baseURL,
            // Run agent jobs in-process so e2e does not need a QStash server.
            JOB_DISPATCH: process.env.JOB_DISPATCH ?? "inline",
          },
        },
        {
          name: "web",
          command: `pnpm --filter @autobiz/web exec next dev --port ${webPort}`,
          url: baseURL,
          reuseExistingServer: !isCi,
          timeout: 180_000,
          env: {
            NEXT_PUBLIC_API_URL: apiUrl,
          },
        },
      ],
});
