import { expect, test } from "@playwright/test";
import { signInAsOwner } from "./helpers";

/**
 * Walks the owner through recording a cash payment on the first unpaid
 * invoice. Cash payments are auto-confirmed, so a single dialog suffices.
 * Asserts the payment appears in the payments table.
 */
test("owner can record a cash payment on an unpaid invoice", async ({ page }) => {
	await signInAsOwner(page);
	await page.goto("/invoices?status=unpaid");

	// Open the first unpaid invoice.
	await page
		.getByRole("link", { name: /^(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)/ })
		.first()
		.click();
	await expect(page).toHaveURL(/\/invoices\/[0-9a-f-]+/);

	// The "Catat pembayaran" button is the entry point for cash/manual payments.
	const recordBtn = page.getByRole("button", { name: /catat pembayaran/i });
	await recordBtn.click();

	// Dialog opens. Fill the amount (label is "Nominal" in the source).
	await page.getByLabel("Nominal").fill("100000");
	// Date defaults to empty; fill today. (Field is optional in the schema.)
	const today = new Date().toISOString().slice(0, 10);
	await page.getByLabel("Tanggal bayar").fill(today);

	// Submit — the submit button label is "Catat" (not "Catat pembayaran").
	await page.getByRole("button", { name: "Catat" }).click();

	// Dialog closes + a success toast appears; the payments table now has ≥1 row.
	await expect(recordBtn).toBeVisible();
	// The "Pembayaran" section is rendered on the detail page; after a
	// successful record it switches from the empty-state ("Belum ada
	// pembayaran") to a payment table with a Jumlah column.
	await expect(page.getByRole("heading", { name: "Pembayaran" })).toBeVisible();
	await expect(
		page.getByText("Belum ada pembayaran"),
	).not.toBeVisible();
});
