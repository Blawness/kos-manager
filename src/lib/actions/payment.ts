"use server";

import { revalidatePath } from "next/cache";
import {
  ownerActionClient,
  tenantActionClient,
} from "@/lib/actions/safe-action";
import { parseRupiah } from "@/lib/money";
import {
  confirmPaymentForOrg,
  recordPaymentForOrg,
  rejectPaymentForOrg,
  submitPaymentProofForTenant,
} from "@/lib/payments/service";
import { storage } from "@/lib/storage";
import { todayInJakarta } from "@/lib/time";
import {
  confirmPaymentSchema,
  recordPaymentSchema,
  rejectPaymentSchema,
  submitPaymentProofSchema,
} from "@/lib/validators/payment";

/**
 * Tenant uploads a transfer proof for one of their own invoices. The File is
 * passed through next-safe-action as part of the input object (React serializes
 * File across the Server Action boundary); the tenant session is enforced by
 * `tenantActionClient`, and invoice ownership is re-verified inside the service
 * transaction. The proof is saved via the storage adapter BEFORE the DB row is
 * written, and its authorized URL is stored on the payment.
 */
export const submitPaymentProof = tenantActionClient
  .inputSchema(submitPaymentProofSchema)
  .action(async ({ parsedInput, ctx }) => {
    const amount = parseRupiah(parsedInput.amount) as number;
    const { url } = await storage.saveProof({
      file: parsedInput.file,
      organizationId: ctx.organizationId,
      invoiceId: parsedInput.invoiceId,
    });

    const created = await submitPaymentProofForTenant(
      ctx.organizationId,
      ctx.tenantId,
      ctx.userId,
      todayInJakarta(),
      {
        invoiceId: parsedInput.invoiceId,
        amount,
        paidAt: parsedInput.paidAt,
        proofFileUrl: url,
      },
    );

    revalidatePath("/portal");
    return { payment: created };
  });

/** Owner records a direct (e.g. cash) payment — confirmed immediately. */
export const recordPayment = ownerActionClient
  .inputSchema(recordPaymentSchema)
  .action(async ({ parsedInput, ctx }) => {
    const amount = parseRupiah(parsedInput.amount) as number;
    const created = await recordPaymentForOrg(
      ctx.organizationId,
      ctx.userId,
      todayInJakarta(),
      {
        invoiceId: parsedInput.invoiceId,
        amount,
        paidAt: parsedInput.paidAt,
        method: parsedInput.method,
      },
    );

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${parsedInput.invoiceId}`);
    return { payment: created };
  });

/** Owner confirms a pending proof; recomputes invoice status. */
export const confirmPayment = ownerActionClient
  .inputSchema(confirmPaymentSchema)
  .action(async ({ parsedInput, ctx }) => {
    const updated = await confirmPaymentForOrg(
      ctx.organizationId,
      ctx.userId,
      todayInJakarta(),
      parsedInput.paymentId,
    );

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${updated.invoiceId}`);
    return { payment: updated };
  });

/** Owner rejects a pending proof with a required reason; row is kept. */
export const rejectPayment = ownerActionClient
  .inputSchema(rejectPaymentSchema)
  .action(async ({ parsedInput, ctx }) => {
    const updated = await rejectPaymentForOrg(
      ctx.organizationId,
      ctx.userId,
      todayInJakarta(),
      parsedInput.paymentId,
      parsedInput.rejectionReason,
    );

    revalidatePath("/invoices");
    revalidatePath(`/invoices/${updated.invoiceId}`);
    return { payment: updated };
  });
