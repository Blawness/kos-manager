import { z } from "zod";
import { parseRupiah } from "@/lib/money";

/**
 * Payment input schemas. `organizationId` / `tenantId` / `userId` are injected
 * by the safe-action clients; `invoiceId` / `paymentId` are re-verified against
 * the session scope inside the action. Amounts arrive as grouped-rupiah strings
 * and are parsed in the action.
 */

/** Max proof upload size: 5 MB. */
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

/** Accepted proof content types (images + PDF). */
export const ACCEPTED_PROOF_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Tanggal tidak valid." })
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), {
    message: "Tanggal tidak valid.",
  });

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

const proofFileSchema = z
  .instanceof(File, { message: "Berkas bukti wajib diunggah." })
  .refine((f) => f.size > 0, { message: "Berkas bukti wajib diunggah." })
  .refine((f) => f.size <= MAX_PROOF_BYTES, {
    message: "Ukuran berkas maksimal 5 MB.",
  })
  .refine((f) => (ACCEPTED_PROOF_TYPES as readonly string[]).includes(f.type), {
    message: "Format harus gambar (JPG, PNG, WebP) atau PDF.",
  });

/** Tenant proof upload. `file` is a File serialized across the action boundary. */
export const submitPaymentProofSchema = z.object({
  invoiceId: z.uuid({ message: "Tagihan tidak valid." }),
  amount: amountSchema,
  paidAt: dateOnlySchema,
  file: proofFileSchema,
});

export const recordPaymentSchema = z.object({
  invoiceId: z.uuid({ message: "Tagihan tidak valid." }),
  amount: amountSchema,
  paidAt: dateOnlySchema,
  method: z.enum(["transfer", "cash", "other"], {
    message: "Metode pembayaran tidak valid.",
  }),
});

export const confirmPaymentSchema = z.object({
  paymentId: z.uuid({ message: "Pembayaran tidak valid." }),
});

export const rejectPaymentSchema = z.object({
  paymentId: z.uuid({ message: "Pembayaran tidak valid." }),
  rejectionReason: z
    .string()
    .trim()
    .min(1, { message: "Alasan penolakan wajib diisi." })
    .max(500, { message: "Alasan terlalu panjang." }),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type RejectPaymentInput = z.infer<typeof rejectPaymentSchema>;
