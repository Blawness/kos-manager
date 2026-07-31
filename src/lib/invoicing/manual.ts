/**
 * Manual invoice + invoice-item mutations, org-scoped. Kept out of the pure
 * `generate.ts` module because these require an `organizationId` ownership
 * guard, but they stay free of session/request coupling so the actions in
 * `src/lib/actions/invoice.ts` are thin wrappers and the logic is testable
 * against the dev DB.
 *
 * `totalAmount` is always the SUM of the invoice's items (recomputed inside a
 * transaction), so it can never drift from the line items.
 */

import { and, eq, sql } from "drizzle-orm";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import { type Invoice, invoice, invoiceItem, tenancy } from "@/lib/db/schema";

/** Postgres unique-violation SQLSTATE. */
const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === UNIQUE_VIOLATION
  );
}

export type CreateManualInvoiceArgs = {
  tenancyId: string;
  /** Used as periodStart, periodEnd, and dueDate for this one-off charge. */
  dueDate: string;
  description: string;
  amount: number;
};

/**
 * Creates a standalone manual invoice (e.g. a fine or repair charge) for a
 * tenancy owned by the org, with a single line item. The one-off charge uses
 * `dueDate` for its period as well. A collision with an existing invoice for
 * the same (tenancyId, periodStart) surfaces as a friendly error rather than a
 * 500 — the owner can add the charge as an item on the existing invoice instead.
 */
export async function createManualInvoiceForOrg(
  organizationId: string,
  args: CreateManualInvoiceArgs,
): Promise<Invoice> {
  return db.transaction(async (tx) => {
    const [ownedTenancy] = await tx
      .select({ id: tenancy.id })
      .from(tenancy)
      .where(
        and(
          eq(tenancy.id, args.tenancyId),
          eq(tenancy.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!ownedTenancy) {
      throw new ActionError("Penyewaan tidak ditemukan.");
    }

    let created: Invoice;
    try {
      const [row] = await tx
        .insert(invoice)
        .values({
          organizationId,
          tenancyId: ownedTenancy.id,
          periodStart: args.dueDate,
          periodEnd: args.dueDate,
          dueDate: args.dueDate,
          totalAmount: args.amount,
          status: "unpaid",
        })
        .returning();
      created = row;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(
          "Sudah ada tagihan dengan periode yang sama untuk penyewaan ini.",
        );
      }
      throw error;
    }

    await tx.insert(invoiceItem).values({
      organizationId,
      invoiceId: created.id,
      description: args.description,
      amount: args.amount,
    });

    return created;
  });
}

export type AddInvoiceItemArgs = {
  invoiceId: string;
  description: string;
  amount: number;
};

/**
 * Adds a line item to an invoice owned by the org and recomputes the invoice's
 * `totalAmount` as the SUM of all its items — all in one transaction.
 */
export async function addInvoiceItemForOrg(
  organizationId: string,
  args: AddInvoiceItemArgs,
): Promise<Invoice> {
  return db.transaction(async (tx) => {
    const [ownedInvoice] = await tx
      .select({ id: invoice.id })
      .from(invoice)
      .where(
        and(
          eq(invoice.id, args.invoiceId),
          eq(invoice.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!ownedInvoice) {
      throw new ActionError("Tagihan tidak ditemukan.");
    }

    await tx.insert(invoiceItem).values({
      organizationId,
      invoiceId: ownedInvoice.id,
      description: args.description,
      amount: args.amount,
    });

    const [{ total }] = await tx
      .select({
        total: sql<number>`coalesce(sum(${invoiceItem.amount}), 0)::int`,
      })
      .from(invoiceItem)
      .where(eq(invoiceItem.invoiceId, ownedInvoice.id));

    const [updated] = await tx
      .update(invoice)
      .set({ totalAmount: total })
      .where(eq(invoice.id, ownedInvoice.id))
      .returning();

    return updated;
  });
}
