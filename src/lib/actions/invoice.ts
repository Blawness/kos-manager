"use server";

import { revalidatePath } from "next/cache";
import { ownerActionClient } from "@/lib/actions/safe-action";
import { generateInvoicesForOrg } from "@/lib/invoicing/generate";
import {
  addInvoiceItemForOrg,
  createManualInvoiceForOrg,
} from "@/lib/invoicing/manual";
import { parseRupiah } from "@/lib/money";
import { todayInJakarta } from "@/lib/time";
import {
  addInvoiceItemSchema,
  createManualInvoiceSchema,
} from "@/lib/validators/invoice";

/**
 * Manually triggers current-month invoice generation for the session org.
 * Wraps the same idempotent `generateInvoicesForOrg` the cron uses, so pressing
 * the button twice never duplicates invoices.
 */
export const generateInvoicesNow = ownerActionClient.action(async ({ ctx }) => {
  const summary = await generateInvoicesForOrg(
    ctx.organizationId,
    todayInJakarta(),
  );
  revalidatePath("/invoices");
  return summary;
});

export const createManualInvoice = ownerActionClient
  .inputSchema(createManualInvoiceSchema)
  .action(async ({ parsedInput, ctx }) => {
    const amount = parseRupiah(parsedInput.amount) as number;
    const created = await createManualInvoiceForOrg(ctx.organizationId, {
      tenancyId: parsedInput.tenancyId,
      dueDate: parsedInput.dueDate,
      description: parsedInput.description,
      amount,
    });
    revalidatePath("/invoices");
    return { invoice: created };
  });

export const addInvoiceItem = ownerActionClient
  .inputSchema(addInvoiceItemSchema)
  .action(async ({ parsedInput, ctx }) => {
    const amount = parseRupiah(parsedInput.amount) as number;
    const updated = await addInvoiceItemForOrg(ctx.organizationId, {
      invoiceId: parsedInput.invoiceId,
      description: parsedInput.description,
      amount,
    });
    revalidatePath("/invoices");
    revalidatePath(`/invoices/${parsedInput.invoiceId}`);
    return { invoice: updated };
  });
