/**
 * Org-scoped WA reminder mutations. Kept free of session/request coupling (the
 * actions in `src/lib/actions/wa.ts` are thin wrappers that pass the org id
 * resolved from the session) so they can be tested against the dev DB. Every
 * mutation filters by `organizationId`, so it can never touch another org's row.
 */

import { and, eq } from "drizzle-orm";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import {
  type Invoice,
  invoice,
  type Organization,
  organization,
} from "@/lib/db/schema";
import { SUPPORTED_PLACEHOLDERS, validateTemplate } from "@/lib/wa/template";

export type WaSettingsArgs = {
  /** Custom template, or null to fall back to the default. */
  waTemplate: string | null;
  /** Transfer instructions appended to every reminder, or null. */
  paymentInstructions: string | null;
};

/**
 * Saves the org's WA template + transfer instructions. Rejects a template that
 * uses any unknown placeholder BEFORE writing, with a message listing the
 * offending tokens — the same validation the settings editor previews.
 */
export async function updateOrgWaSettings(
  organizationId: string,
  args: WaSettingsArgs,
): Promise<Organization> {
  if (args.waTemplate) {
    const unknown = validateTemplate(args.waTemplate);
    if (unknown.length > 0) {
      throw new ActionError(
        `Placeholder tidak dikenal: ${unknown
          .map((u) => `{${u}}`)
          .join(", ")}. Gunakan hanya: ${SUPPORTED_PLACEHOLDERS.map(
          (p) => `{${p}}`,
        ).join(", ")}.`,
      );
    }
  }

  const [updated] = await db
    .update(organization)
    .set({
      waTemplate: args.waTemplate,
      paymentInstructions: args.paymentInstructions,
    })
    .where(eq(organization.id, organizationId))
    .returning();

  if (!updated) {
    throw new ActionError("Organisasi tidak ditemukan.");
  }
  return updated;
}

/**
 * Stamps `invoice.lastRemindedAt = now` for an invoice in the given org. The
 * WHERE clause is scoped by BOTH invoice id AND organization id, so a caller
 * can never mark another org's invoice as reminded (returns nothing → throws).
 * Idempotent: each call simply overwrites with the newest timestamp.
 */
export async function markInvoiceRemindedForOrg(
  organizationId: string,
  invoiceId: string,
  now: Date,
): Promise<Invoice> {
  const [updated] = await db
    .update(invoice)
    .set({ lastRemindedAt: now })
    .where(
      and(
        eq(invoice.id, invoiceId),
        eq(invoice.organizationId, organizationId),
      ),
    )
    .returning();

  if (!updated) {
    throw new ActionError("Tagihan tidak ditemukan.");
  }
  return updated;
}
