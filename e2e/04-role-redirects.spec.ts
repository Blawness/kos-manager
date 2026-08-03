import { expect, test } from "@playwright/test";
import { signInAsOwner } from "./helpers";

/**
 * Role-based access guards. The (owner) layout redirects non-owners to
 * /portal, and the (tenant) layout redirects non-tenants back to /sign-in.
 * We don't need a real tenant account to verify the owner-side redirect.
 */
test.describe("Role-based redirects", () => {
	test("owner is redirected from /portal back to /dashboard", async ({ page }) => {
		await signInAsOwner(page);
		await page.goto("/portal");
		await expect(page).toHaveURL(/\/dashboard/);
	});

	test("unauthenticated visitor to /portal is sent to /sign-in", async ({ page }) => {
		await page.goto("/portal");
		await expect(page).toHaveURL(/\/sign-in/);
	});

	test("owner can access /settings and see WA template editor", async ({ page }) => {
		await signInAsOwner(page);
		await page.goto("/settings");
		// The settings page renders the page heading + the WA template textarea
		// (seeded with a non-empty value).
		await expect(
			page.getByRole("heading", { name: "Pengaturan" }),
		).toBeVisible();
		const waTextarea = page.getByLabel(/template pesan/i);
		await expect(waTextarea).toBeVisible();
		await expect(waTextarea).not.toHaveValue("");
	});
});
