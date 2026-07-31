import { z } from "zod";
import { parseRupiah } from "@/lib/money";

/**
 * Invoice input schemas. `organizationId` is injected by `ownerActionClient`;
 * `tenancyId` / `invoiceId` are re-verified against the session org inside the
 * action. Amounts arrive as grouped-rupiah strings and are parsed in the action.
 */

/** ISO date-only string, e.g. "2025-01-31". */
const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Tanggal tidak valid." })
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), {
    message: "Tanggal tidak valid.",
  });

/** Positive rupiah amount (must be > 0 for a chargeable line). */
const amountSchema = z
  .string()
  .trim()
  .refine(
    (v) => {
      const parsed = parseRupiah(v);
      return parsed !== null && parsed > 0;
    },
    { message: "Masukkan nominal rupiah yang valid (lebih dari 0)." },
  );

const descriptionSchema = z
  .string()
  .trim()
  .min(1, { message: "Deskripsi wajib diisi." })
  .max(200, { message: "Deskripsi terlalu panjang." });

export const createManualInvoiceSchema = z.object({
  tenancyId: z.uuid({ message: "Penyewaan tidak valid." }),
  dueDate: dateOnlySchema,
  description: descriptionSchema,
  amount: amountSchema,
});

export const addInvoiceItemSchema = z.object({
  invoiceId: z.uuid({ message: "Tagihan tidak valid." }),
  description: descriptionSchema,
  amount: amountSchema,
});

export type CreateManualInvoiceInput = z.infer<
  typeof createManualInvoiceSchema
>;
export type AddInvoiceItemInput = z.infer<typeof addInvoiceItemSchema>;
