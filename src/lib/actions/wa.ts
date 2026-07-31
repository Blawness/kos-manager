"use server";

import { revalidatePath } from "next/cache";
import { ownerActionClient } from "@/lib/actions/safe-action";
import {
  markInvoiceRemindedSchema,
  updateWaTemplateSchema,
} from "@/lib/validators/wa";
import {
  markInvoiceRemindedForOrg,
  updateOrgWaSettings,
} from "@/lib/wa/service";

/**
 * Owner saves their WA reminder template + transfer instructions for the
 * session org. The service rejects unknown placeholders (clear message) before
 * writing. v1 never sends WhatsApp — this only shapes the draft message body.
 */
export const updateWaTemplate = ownerActionClient
  .inputSchema(updateWaTemplateSchema)
  .action(async ({ parsedInput, ctx }) => {
    const updated = await updateOrgWaSettings(ctx.organizationId, {
      waTemplate: parsedInput.waTemplate,
      paymentInstructions: parsedInput.paymentInstructions,
    });
    revalidatePath("/settings");
    revalidatePath("/invoices");
    revalidatePath("/dashboard");
    return {
      waTemplate: updated.waTemplate,
      paymentInstructions: updated.paymentInstructions,
    };
  });

/**
 * Owner marks an invoice (in their org) as reminded — fired when they open the
 * `wa.me` link — so the arrears/invoices lists can show "terakhir ditagih …".
 * Org-scoped inside the service; idempotent (stamps the newest timestamp).
 */
export const markInvoiceReminded = ownerActionClient
  .inputSchema(markInvoiceRemindedSchema)
  .action(async ({ parsedInput, ctx }) => {
    const updated = await markInvoiceRemindedForOrg(
      ctx.organizationId,
      parsedInput.invoiceId,
      new Date(),
    );
    revalidatePath("/invoices");
    revalidatePath(`/invoices/${parsedInput.invoiceId}`);
    revalidatePath("/dashboard");
    return { lastRemindedAt: updated.lastRemindedAt };
  });
