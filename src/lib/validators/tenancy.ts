import { z } from "zod";
import { parseRupiah } from "@/lib/money";

/**
 * Tenancy (placement / checkout) input schemas. `organizationId` is injected by
 * `ownerActionClient`; `roomId` / `tenantId` / `id` are re-verified against the
 * session org inside the action. Validation-only strings; the action coerces.
 */

/** ISO date-only string, e.g. "2025-01-31". */
const dateOnlySchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Tanggal tidak valid." })
  .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), {
    message: "Tanggal tidak valid.",
  });

/** Due day 1–28 (mirrors the DB check constraint), arrives as a string. */
const dueDayOfMonthSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, { message: "Tanggal jatuh tempo harus berupa angka." })
  .refine(
    (v) => {
      const n = Number(v);
      return n >= 1 && n <= 28;
    },
    { message: "Tanggal jatuh tempo harus antara 1 dan 28." },
  );

/** Optional rupiah deposit; blank means "no deposit". */
const depositSchema = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || parseRupiah(v) !== null, {
    message: "Masukkan nominal rupiah yang valid.",
  });

export const createTenancySchema = z.object({
  roomId: z.uuid({ message: "Kamar tidak valid." }),
  tenantId: z.uuid({ message: "Penyewa tidak valid." }),
  startDate: dateOnlySchema,
  dueDayOfMonth: dueDayOfMonthSchema,
  deposit: depositSchema,
});

export const endTenancySchema = z.object({
  id: z.uuid({ message: "Penyewaan tidak valid." }),
});

export type CreateTenancyInput = z.infer<typeof createTenancySchema>;
export type EndTenancyInput = z.infer<typeof endTenancySchema>;
