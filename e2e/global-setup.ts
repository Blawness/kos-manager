import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";

/**
 * Playwright global setup runs in a fresh Node process — .env is not auto
 * loaded. Mirror `test/setup-env.ts` so DATABASE_URL is available here too.
 */
try {
	const raw = readFileSync(path.resolve(process.cwd(), ".env"), "utf8");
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
		if (!(key in process.env)) process.env[key] = value;
	}
} catch {
	// No .env present (e.g. CI) — rely on real env vars.
}

/**
 * Playwright global setup. Runs once before the whole suite.
 *
 * Reseeds the dev database (`pnpm db:seed`) so the e2e suite always boots
 * from a known state — predictable dev owner, 8 tenancies, 8 invoices (with
 * 2 unpaid / 1 with pending payment). This makes tests independent of any
 * data the developer left behind from manual testing.
 *
 * The standard `pnpm db:seed` only deletes the dev owner user; tenant users
 * created by an earlier invitation-acceptance test and any e2e sign-up
 * users would otherwise linger and trip unique constraints on re-run. We
 * wipe those here, after the seed has finished (so the just-recreated dev
 * owner is safe).
 */
export default async function globalSetup() {
	if (!process.env.DATABASE_URL) {
		throw new Error("DATABASE_URL is not set; cannot run e2e suite.");
	}
	console.log("[e2e] Reseeding dev database…");
	try {
		execSync("pnpm db:seed", { stdio: "inherit", cwd: process.cwd() });
	} catch (err) {
		throw new Error(
			`Failed to seed database before e2e run. Make sure DATABASE_URL is set and the DB is reachable.\n${err}`,
		);
	}

	// Wipe leftover non-owner users (tenant users from prior acceptance tests,
	// plus e2e sign-up test users with the well-known @example.test domain).
	const pool = new Pool({ connectionString: process.env.DATABASE_URL });
	try {
		const result = await pool.query<{ count: string }>(
			`DELETE FROM "user"
			 WHERE email <> $1
			   AND (role = 'tenant' OR email LIKE '%@example.test')`,
			["owner@dev.local"],
		);
		console.log(
			`[e2e] Cleaned up ${result.rowCount ?? 0} leftover non-owner user(s).`,
		);
	} finally {
		await pool.end();
	}
	console.log("[e2e] Seed complete. Running tests.");
}
