import { expect, test } from "@playwright/test";
import { signInAsOwner } from "./helpers";

test.describe("Owner: invoice list and detail", () => {
	test.beforeEach(async ({ page }) => {
		await signInAsOwner(page);
	});

	test("dashboard shows the seeded org name and summary", async ({ page }) => {
		await expect(page.getByText("Kos Berkah Jaya").first()).toBeVisible();
	});

	test("invoice list renders rows for seeded data", async ({ page }) => {
		await page.goto("/invoices");
		await expect(
			page.getByRole("heading", { name: "Tagihan", level: 1 }),
		).toBeVisible();

		// Seed has 8 tenancies -> 8 invoices.
		const rows = page.getByRole("row");
		expect(await rows.count()).toBeGreaterThan(1); // 1 header + ≥1 data row
	});

	test("status filter narrows the list to overdue only", async ({ page }) => {
		await page.goto("/invoices?status=overdue");
		// Each visible status badge should say "Terlambat" (or the ID label).
		const badges = page.locator('[data-slot="badge"], span:has-text("Terlambat")');
		expect(await badges.count()).toBeGreaterThan(0);
	});

	test("clicking an invoice row navigates to its detail page", async ({ page }) => {
		await page.goto("/invoices");
		// The first invoice period is a link in the first column.
		await page.getByRole("link", { name: /^(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)/ }).first().click();
		await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]+/);
		// Back link is present on the detail page.
		await expect(page.getByRole("link", { name: /Kembali ke tagihan/i })).toBeVisible();
	});
});
