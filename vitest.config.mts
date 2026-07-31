import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Loads .env into process.env before env validation / DB connection.
    setupFiles: ["./test/setup-env.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
