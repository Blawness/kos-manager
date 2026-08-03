import type { APIRequestContext, Page } from "@playwright/test";

/**
 * Test-time dev owner credentials. Matches `pnpm db:seed` defaults so the
 * suite is predictable without seeding inside Playwright. If you change the
 * seed, update here.
 */
export const DEV_OWNER = {
	email: "owner@dev.local",
	password: "password123",
	name: "Ibu Sari Berkah",
} as const;

/**
 * Sign in via the UI as a given owner. Fastest path for browser-driven
 * tests: fills the form, waits for the post-login redirect to settle.
 */
export async function signInAsOwner(
	page: Page,
	creds: { email: string; password: string } = DEV_OWNER,
): Promise<void> {
	await page.goto("/sign-in");
	await page.getByLabel("Email").fill(creds.email);
	await page.getByLabel("Kata sandi").fill(creds.password);
	await page.getByRole("button", { name: "Masuk" }).click();
	// Owner lands on /dashboard after sign-in.
	await page.waitForURL(/\/dashboard/);
}

/**
 * Sign in via Better Auth's REST API. Useful for setting up state without
 * paying the cost of driving the sign-in form (e.g. before each test in a
 * `test.beforeEach`).
 *
 * Returns the cookies that should be attached to subsequent requests /
 * browser contexts.
 */
export async function signInAsOwnerViaApi(
	request: APIRequestContext,
	creds: { email: string; password: string } = DEV_OWNER,
): Promise<void> {
	const res = await request.post("/api/auth/sign-in/email", {
		data: { email: creds.email, password: creds.password },
	});
	if (!res.ok()) {
		throw new Error(
			`Sign-in failed (${res.status()}): ${await res.text()}`,
		);
	}
}

/**
 * Sign up a fresh owner through the UI. Returns the credentials used so
 * tests can reference them (e.g. for assertions or follow-up API calls).
 *
 * Uses a timestamped email so reruns don't collide with prior runs in the
 * dev DB. Note: this leaves a real user + org behind in the DB; for a
 * hermetic suite, use a per-test Neon branch instead.
 */
export async function signUpNewOwner(
	page: Page,
	overrides: { name?: string; businessName?: string; email?: string; password?: string } = {},
): Promise<{ email: string; password: string; name: string; businessName: string }> {
	const ts = Date.now();
	const creds = {
		name: overrides.name ?? `E2E Owner ${ts}`,
		businessName: overrides.businessName ?? `E2E Kos ${ts}`,
		email: overrides.email ?? `e2e-owner-${ts}@example.test`,
		password: overrides.password ?? "password1234",
	};

	await page.goto("/sign-up");
	await page.getByLabel("Nama lengkap").fill(creds.name);
	await page.getByLabel("Nama usaha").fill(creds.businessName);
	await page.getByLabel("Email").fill(creds.email);
	await page.getByLabel("Kata sandi").fill(creds.password);
	await page.getByRole("button", { name: "Daftar" }).click();
	await page.waitForURL(/\/dashboard/);

	return creds;
}
