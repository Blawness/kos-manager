/**
 * Payment mutations, scoped by org/tenant. Kept free of session/request
 * coupling (the actions in `src/lib/actions/payment.ts` are thin wrappers that
 * pass ids resolved from the session) so the money logic is testable against
 * the dev DB.
 *
 * Invariants enforced here:
 *  - Every mutation re-verifies the target invoice/payment against the caller's
 *    org (and, for tenants, their tenant id) INSIDE the transaction. Ids are
 *    never trusted from client input.
 *  - `invoice.status` is recomputed from CONFIRMED payments in the SAME
 *    transaction as any payment change (see {@link recomputeInvoiceStatus}).
 *  - Payments are an immutable audit trail: rejecting sets `status = 'rejected'`
 *    and keeps the row. NOTHING here ever deletes a payment.
 */

import { and, eq } from "drizzle-orm";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import {
  invoice,
  type Payment,
  type PaymentMethod,
  payment,
  tenancy,
} from "@/lib/db/schema";
import { recomputeInvoiceStatus } from "@/lib/payments/status";

export type SubmitPaymentProofArgs = {
  invoiceId: string;
  amount: number;
  paidAt: string;
  proofFileUrl: string;
};

/**
 * Tenant uploads a transfer proof for one of THEIR OWN invoices. Verifies the
 * invoice belongs to the tenant (invoice → tenancy → tenantId) inside the
 * transaction, then inserts a `pending`, `transfer` payment recorded by the
 * tenant's user. Pending money is never counted, so the recompute here can only
 * keep the invoice unpaid/partial/overdue — never `paid`.
 */
export async function submitPaymentProofForTenant(
  organizationId: string,
  tenantId: string,
  recordedByUserId: string,
  asOf: string,
  args: SubmitPaymentProofArgs,
): Promise<Payment> {
  return db.transaction(async (tx) => {
    const [ownedInvoice] = await tx
      .select({ id: invoice.id })
      .from(invoice)
      .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
      .where(
        and(
          eq(invoice.id, args.invoiceId),
          eq(invoice.organizationId, organizationId),
          eq(tenancy.tenantId, tenantId),
        ),
      )
      .limit(1);
    if (!ownedInvoice) {
      throw new ActionError("Tagihan tidak ditemukan.");
    }

    const [created] = await tx
      .insert(payment)
      .values({
        organizationId,
        invoiceId: ownedInvoice.id,
        amount: args.amount,
        paidAt: args.paidAt,
        method: "transfer",
        proofFileUrl: args.proofFileUrl,
        status: "pending",
        recordedByUserId,
      })
      .returning();

    // Pending payments do not count toward `paid`; recompute keeps due-date
    // driven status (unpaid/overdue/partial) accurate as of now.
    await recomputeInvoiceStatus(tx, ownedInvoice.id, asOf);

    return created;
  });
}

export type RecordPaymentArgs = {
  invoiceId: string;
  amount: number;
  paidAt: string;
  method: PaymentMethod;
};

/**
 * Owner records a direct payment (e.g. cash) against an invoice in their org.
 * The payment is `confirmed` immediately — recorded AND confirmed by the owner
 * — then the invoice status is recomputed in the same transaction.
 */
export async function recordPaymentForOrg(
  organizationId: string,
  ownerUserId: string,
  asOf: string,
  args: RecordPaymentArgs,
): Promise<Payment> {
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

    const [created] = await tx
      .insert(payment)
      .values({
        organizationId,
        invoiceId: ownedInvoice.id,
        amount: args.amount,
        paidAt: args.paidAt,
        method: args.method,
        status: "confirmed",
        recordedByUserId: ownerUserId,
        confirmedByUserId: ownerUserId,
        confirmedAt: new Date(),
      })
      .returning();

    await recomputeInvoiceStatus(tx, ownedInvoice.id, asOf);

    return created;
  });
}

/**
 * Owner confirms a `pending` payment on an invoice in their org. Sets it
 * `confirmed` + stamps confirmer/timestamp, then recomputes invoice status
 * (which may become `partial` or `paid`). Errors if the payment is not pending.
 */
export async function confirmPaymentForOrg(
  organizationId: string,
  ownerUserId: string,
  asOf: string,
  paymentId: string,
): Promise<Payment> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(payment)
      .where(
        and(
          eq(payment.id, paymentId),
          eq(payment.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!target) {
      throw new ActionError("Pembayaran tidak ditemukan.");
    }
    if (target.status !== "pending") {
      throw new ActionError("Pembayaran ini sudah diproses.");
    }

    const [updated] = await tx
      .update(payment)
      .set({
        status: "confirmed",
        confirmedByUserId: ownerUserId,
        confirmedAt: new Date(),
        rejectionReason: null,
      })
      .where(eq(payment.id, target.id))
      .returning();

    await recomputeInvoiceStatus(tx, target.invoiceId, asOf);

    return updated;
  });
}

/**
 * Owner rejects a `pending` payment on an invoice in their org, with a required
 * reason. Sets it `rejected` (the row is kept — immutable audit trail) and
 * recomputes invoice status (rejected money is never counted).
 */
export async function rejectPaymentForOrg(
  organizationId: string,
  ownerUserId: string,
  asOf: string,
  paymentId: string,
  rejectionReason: string,
): Promise<Payment> {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(payment)
      .where(
        and(
          eq(payment.id, paymentId),
          eq(payment.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!target) {
      throw new ActionError("Pembayaran tidak ditemukan.");
    }
    if (target.status !== "pending") {
      throw new ActionError("Pembayaran ini sudah diproses.");
    }

    const [updated] = await tx
      .update(payment)
      .set({
        status: "rejected",
        confirmedByUserId: ownerUserId,
        confirmedAt: new Date(),
        rejectionReason,
      })
      .where(eq(payment.id, target.id))
      .returning();

    await recomputeInvoiceStatus(tx, target.invoiceId, asOf);

    return updated;
  });
}
