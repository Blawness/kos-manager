import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Loads .env into process.env before env validation / DB connection.
    setupFiles: ["./test/setup-env.ts"],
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
