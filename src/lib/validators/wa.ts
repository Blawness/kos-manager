import { z } from "zod";

/**
 * WA reminder input schemas. `organizationId` is injected by the owner
 * safe-action client; `invoiceId` is re-verified against the session org inside
 * the action. Placeholder validity is enforced in the service (so it can return
 * a message naming the offending tokens) — here we only bound the sizes.
 */

/** Empty textareas mean "reset to default" → normalized to null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: `Teks terlalu panjang (maksimal ${max} karakter).` })
    .transform((v) => (v === "" ? null : v))
    .nullable();

export const updateWaTemplateSchema = z.object({
  waTemplate: optionalText(2000),
  paymentInstructions: optionalText(2000),
});

export const markInvoiceRemindedSchema = z.object({
  invoiceId: z.uuid({ message: "Tagihan tidak valid." }),
});

export type UpdateWaTemplateInput = z.input<typeof updateWaTemplateSchema>;
