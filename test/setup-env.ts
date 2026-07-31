import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Loads variables from the project's .env into process.env before the t3-env
 * validation in `src/env.ts` runs. Keeps DB-backed tests (e.g. the tenant
 * isolation suite) able to connect without depending on the dev server.
 */
try {
  const envPath = path.resolve(process.cwd(), ".env");
  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
} catch {
  // No .env present (e.g. CI with real env vars) — rely on process.env.
}
