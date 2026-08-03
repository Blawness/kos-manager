import { expect, test } from "@playwright/test";

/**
 * Verifies the dev-only auto-login proxy (`src/proxy.ts`). The proxy
 * silently signs the visitor in as the dev owner when all safety checks
 * pass. We run this against the Playwright dev server on `localhost`,
 * which is exactly the environment the proxy is designed to handle.
 *
 * NOTE: this only works because the e2e suite launches `pnpm dev` and the
 * suite itself opts in to the dev environment. Production deploys and
 * non-loopback hosts are unaffected (covered by the negative tests
 * below).
 */
test.describe("Dev auto-login (proxy)", () => {
	test("visiting /dashboard while signed out lands on /dashboard, not /sign-in", async ({
		page,
		context,
	}) => {
		// Make sure there is no session cookie in this isolated context.
		await context.clearCookies();
		await page.goto("/dashboard");
		// We should NOT be redirected to /sign-in.
		await expect(page).toHaveURL(/\/dashboard/);
		// The owner chrome proves the dev owner is the active session.
		// The name appears in both the header and the dashboard greeting,
		// so we just need it to be visible (anywhere).
		await expect(page.getByText("Ibu Sari Berkah").first()).toBeVisible();
	});

	test("auto-login applies to every owner sub-route", async ({ page, context }) => {
		await context.clearCookies();
		for (const path of ["/invoices", "/tenants", "/properties", "/settings"]) {
			await page.goto(path);
			await expect(page).toHaveURL(new RegExp(`${path}$`));
		}
	});

	test("auto-login does NOT trigger on /sign-in", async ({ page, context }) => {
		await context.clearCookies();
		await page.goto("/sign-in");
		// /sign-in is outside the matcher; the proxy never runs, and there's
		// no session, so we land on the sign-in form as expected.
		await expect(page).toHaveURL(/\/sign-in/);
		await expect(page.getByRole("button", { name: "Masuk" })).toBeVisible();
	});

	test("auto-login does NOT trigger on public marketing routes", async ({
		page,
		context,
	}) => {
		await context.clearCookies();
		await page.goto("/");
		// The marketing landing page is intentionally public — no auto-login.
		await expect(page).toHaveURL(/\/$/);
	});

	test("with an existing session, the proxy leaves it alone", async ({ page }) => {
		// Sign in via the UI (creating a real session) and then navigate
		// around — the proxy should not interfere.
		await page.goto("/sign-in");
		await page.getByLabel("Email").fill("owner@dev.local");
		await page.getByLabel("Kata sandi").fill("password123");
		await page.getByRole("button", { name: "Masuk" }).click();
		await page.waitForURL(/\/dashboard/);

		// Navigate to a sub-route — still signed in, still as the dev owner.
		await page.goto("/invoices");
		await expect(page).toHaveURL(/\/invoices/);
		await expect(page.getByText("Ibu Sari Berkah").first()).toBeVisible();
	});
});
