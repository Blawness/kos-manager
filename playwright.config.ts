import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E configuration for kos-manager.
 *
 * Strategy:
 *  - Reuse the dev Neon database and dev seed (`owner@dev.local` / `password123`).
 *  - Tests create their own unique org per run (suffixed with a timestamp) so
 *    they never collide with the dev owner's data or with each other.
 *  - Run against `pnpm dev` (no production build needed); Playwright's
 *    `webServer` boots it and waits for the URL to respond before tests run.
 *
 * To run: `pnpm test:e2e`. Add `--ui` for the interactive runner.
 */
const PORT = Number(process.env.PORT ?? 3000);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts/,
  // Reseed the dev DB before the suite so tests start from a known state.
  globalSetup: "./e2e/global-setup.ts",
  // Tests share the same DB; run sequentially to avoid cross-test interference.
  fullyParallel: false,
  workers: 1,
  // Don't fail the whole run on a single flake — surface it for the dev to fix.
  retries: 0,
  reporter: process.env.CI ? "github" : "list",

  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  // Spin up Next.js dev server for the suite. Reuse it if already running
  // (e.g. the dev is iterating on a test while the server stays up).
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
