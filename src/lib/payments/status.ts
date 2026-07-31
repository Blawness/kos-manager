/**
 * Payment → invoice status logic.
 *
 * {@link computeInvoiceStatus} is PURE (no session/request/DB coupling) so the
 * core money rule — an invoice is only ever `paid` when the SUM of its
 * CONFIRMED payments reaches the total — is exhaustively unit-testable.
 *
 * {@link recomputeInvoiceStatus} is the single writer: it re-derives an
 * invoice's status from its confirmed payments inside the caller's transaction
 * and must be called whenever a payment is created or changes status.
 */

import { and, eq, sql } from "drizzle-orm";
import type { db } from "@/lib/db";
import { invoice, payment } from "@/lib/db/schema";
import type { InvoiceStatus } from "@/lib/invoices/status";

/** A Drizzle executor: the base `db` handle or an open transaction. */
export type DbExecutor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type ComputeInvoiceStatusArgs = {
  /** Invoice total in integer rupiah. */
  totalAmount: number;
  /** SUM of the invoice's CONFIRMED payments in integer rupiah. */
  confirmedPaidSum: number;
  /** Invoice due date (`YYYY-MM-DD`, Asia/Jakarta). */
  dueDate: string;
  /** Reference "today" (`YYYY-MM-DD`, Asia/Jakarta). */
  asOf: string;
  /**
   * Whether the invoice has any `pending` (awaiting-confirmation) payment.
   * Pending payments NEVER change the derived status — they only drive a
   * "menunggu konfirmasi" hint in the UI — so this flag does not affect the
   * result. It is accepted to make that guarantee explicit and testable.
   */
  hasPending?: boolean;
};

/**
 * Derives an invoice's status from its total and its CONFIRMED payment sum.
 *
 * Rules (in priority order):
 *  1. `confirmedPaidSum >= totalAmount` → `paid` (only confirmed money counts).
 *  2. otherwise, if past due (`dueDate < asOf`) → `overdue`. This intentionally
 *     covers partially-paid-but-past-due invoices, staying consistent with
 *     {@link markOverdueInvoices} which flips both `unpaid` and `partial`
 *     past-due invoices to `overdue`.
 *  3. otherwise, if `confirmedPaidSum > 0` → `partial`.
 *  4. otherwise → `unpaid`.
 *
 * Pending payments are never counted toward `confirmedPaidSum`, so a pending
 * proof can never make an invoice `paid` or `partial`.
 */
export function computeInvoiceStatus({
  totalAmount,
  confirmedPaidSum,
  dueDate,
  asOf,
}: ComputeInvoiceStatusArgs): InvoiceStatus {
  if (confirmedPaidSum >= totalAmount) {
    return "paid";
  }
  const pastDue = dueDate < asOf;
  if (pastDue) {
    return "overdue";
  }
  if (confirmedPaidSum > 0) {
    return "partial";
  }
  return "unpaid";
}

/**
 * Re-derives and persists `invoice.status` from the invoice's CONFIRMED
 * payments, using the given executor (pass the surrounding transaction). Call
 * this whenever a payment is created, confirmed, or rejected. Returns the new
 * status, or `null` when the invoice does not exist.
 */
export async function recomputeInvoiceStatus(
  exec: DbExecutor,
  invoiceId: string,
  asOf: string,
): Promise<InvoiceStatus | null> {
  const [inv] = await exec
    .select({ totalAmount: invoice.totalAmount, dueDate: invoice.dueDate })
    .from(invoice)
    .where(eq(invoice.id, invoiceId))
    .limit(1);
  if (!inv) {
    return null;
  }

  const [{ confirmedPaidSum }] = await exec
    .select({
      confirmedPaidSum: sql<number>`coalesce(sum(${payment.amount}), 0)::int`,
    })
    .from(payment)
    .where(
      and(eq(payment.invoiceId, invoiceId), eq(payment.status, "confirmed")),
    );

  const status = computeInvoiceStatus({
    totalAmount: inv.totalAmount,
    confirmedPaidSum,
    dueDate: inv.dueDate,
    asOf,
  });

  await exec.update(invoice).set({ status }).where(eq(invoice.id, invoiceId));

  return status;
}
