import { expect, test } from "@playwright/test";
import { signInAsOwner } from "./helpers";

/**
 * End-to-end tenant flow: owner sends an invitation, tenant accepts it via
 * the email link, the system auto-signs them in, and the portal renders
 * their room + invoices. Uses the first seeded tenant (Andi Pratama,
 * `andi1@example.com`) and reuses the dev owner's seeded data.
 */
test("tenant can accept an invitation and access the portal", async ({ page }) => {
	// 1) Owner sends an invitation.
	await signInAsOwner(page);
	await page.goto("/tenants");

	// Click "Undang" in the row for the first tenant. The button is the only
	// one with that text on the page (one per row, in the "Akun penyewa" col).
	await page.getByRole("button", { name: "Undang" }).first().click();

	// Invite dialog opens with the tenant's email pre-filled. Submit it.
	const inviteDialog = page.getByRole("dialog").filter({ hasText: /Undang /i });
	await expect(inviteDialog).toBeVisible();
	await inviteDialog.getByRole("button", { name: /Kirim undangan/i }).click();

	// The "Tautan undangan" dialog appears with a read-only input containing
	// the invite URL. Capture it before closing.
	const linkDialog = page
		.getByRole("dialog")
		.filter({ hasText: /Tautan undangan/i });
	await expect(linkDialog).toBeVisible();
	const inviteUrl = await linkDialog.getByRole("textbox").inputValue();
	expect(inviteUrl).toMatch(/\/invitation\/[A-Za-z0-9_-]+/);
	await linkDialog.getByRole("button", { name: "Tutup" }).click();

	// Sign out so the next nav happens as a clean session.
	await page.getByRole("button", { name: /keluar/i }).click();
	await page.waitForURL(/\/sign-in/);

	// 2) Visit the invite URL as a fresh visitor.
	await page.goto(inviteUrl);
	// The card title is rendered as a <div>, not a heading element, so we
	// match by text directly.
	await expect(page.getByText("Terima undangan").first()).toBeVisible();
	// The card should mention the tenant name (Andi) and the org name.
	await expect(page.getByText("Andi Pratama")).toBeVisible();
	await expect(page.getByText("andi1@example.com")).toBeVisible();

	// 3) Set a password and submit. The form auto-signs the tenant in and
	//    redirects to /portal.
	await page.getByLabel(/^Kata sandi$/i).fill("tenantpass1234");
	await page.getByLabel(/Ulangi kata sandi/i).fill("tenantpass1234");
	await page.getByRole("button", { name: /Aktifkan akun/i }).click();
	await page.waitForURL(/\/portal/);

	// 4) Portal renders the tenant's placement + at least one invoice.
	// The heading names the tenant's own room (seeded room for Andi is A-01).
	await expect(
		page.getByRole("heading", { level: 1, name: "Kamar A-01" }),
	).toBeVisible();
	await expect(page.getByText("Andi Pratama").first()).toBeVisible();
	// Room details moved below the payment block, but must still be present.
	await expect(page.getByText("Detail kamar").first()).toBeVisible();
	// Tenant has at least one current invoice (seed creates one per tenancy).
	await expect(page.getByText("Riwayat tagihan").first()).toBeVisible();
});
