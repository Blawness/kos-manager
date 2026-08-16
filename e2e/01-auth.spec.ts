import { expect, test } from "@playwright/test";
import { signInAsOwner, signUpNewOwner } from "./helpers";

test.describe("Auth flows", () => {
	test("marketing landing page is publicly accessible", async ({ page }) => {
		await page.goto("/");
		// The landing page exists and renders without redirecting to sign-in.
		await expect(page).toHaveURL(/\/$/);
		await expect(page.locator("h1").first()).toBeVisible();
	});

	// Note: in dev mode, owner routes are auto-signed in via `src/proxy.ts`.
	// The equivalent "redirect unauthenticated visitors" assertion lives in
	// e2e/06-dev-auto-login.spec.ts (which verifies the proxy behavior).

	test("sign-up creates an owner and lands on /dashboard", async ({ page }) => {
		const owner = await signUpNewOwner(page);
		// The owner chrome should greet them by their name. Scope this to the
		// topbar: the dashboard body ALSO greets them ("Selamat datang, …"), so
		// an unscoped getByText matches two elements and trips strict mode as
		// soon as both have rendered — a race that made this test flaky.
		await expect(
			page.locator("header").getByText(owner.name, { exact: true }),
		).toBeVisible();
		// The dashboard heading is rendered.
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	});

	test("sign-in with dev seed owner lands on /dashboard", async ({ page }) => {
		await signInAsOwner(page);
		await expect(page).toHaveURL(/\/dashboard/);
		// Sign-out button is visible (only shown when authed).
		await expect(page.getByRole("button", { name: /keluar/i })).toBeVisible();
	});

	test("sign-in rejects wrong password and stays on /sign-in", async ({ page }) => {
		await page.goto("/sign-in");
		await page.getByLabel("Email").fill("owner@dev.local");
		await page.getByLabel("Kata sandi").fill("definitely-wrong");
		await page.getByRole("button", { name: "Masuk" }).click();
		// Better Auth error message is rendered; we stay on /sign-in.
		await expect(page).toHaveURL(/\/sign-in/);
		// The form's own alert is the one with "salah" text. Scope to the form
		// to avoid matching Next.js's route announcer (also role=alert).
		await expect(page.getByRole("alert").filter({ hasText: /salah|invalid/i })).toBeVisible();
	});
});
