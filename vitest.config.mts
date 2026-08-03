import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Loads .env into process.env before env validation / DB connection.
    setupFiles: ["./test/setup-env.ts"],
    // E2E specs live under ./e2e and are owned by Playwright — keep them
    // out of Vitest's discovery so vitest doesn't try to evaluate Playwright's
    // `test()` helper (which is only available inside a Playwright runner).
    include: [
      "src/**/*.{test,spec}.{ts,tsx}",
      "test/**/*.{test,spec}.{ts,tsx}",
    ],
    exclude: ["**/node_modules/**", "e2e/**", ".next/**"],
    // DB-backed suites share the single dev database, and one of them
    // (the cron route test) generates invoices for every active tenancy —
    // including the fixtures other files create. Run files sequentially so
    // those fixtures never overlap in time and the suite stays deterministic.
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
