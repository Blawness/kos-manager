import { z } from "zod";
import { normalizePhoneToE164 } from "@/lib/phone";

/**
 * Tenant & tenancy input schemas. `organizationId` is NEVER accepted from the
 * client — it is injected by `ownerActionClient`. Any `tenantId`/`roomId`/
 * `tenancyId` IS accepted but every action re-verifies it belongs to the
 * session organization before use.
 *
 * Validation-only (no transforms): fields stay strings so `z.input` ===
 * `z.output`, letting one schema drive both the RHF resolver and the server
 * action. The action bodies do the authoritative coercion (`normalizePhoneToE164`,
 * `parseRupiah`, `Number`).
 */

const fullNameSchema = z
  .string()
  .trim()
  .min(1, { message: "Nama penyewa wajib diisi." })
  .max(120, { message: "Nama penyewa terlalu panjang." });

/** Accepts common ID formats; the action stores the normalized E.164 value. */
const phoneSchema = z
  .string()
  .trim()
  .min(1, { message: "Nomor HP wajib diisi." })
  .refine((v) => normalizePhoneToE164(v) !== null, {
    message: "Masukkan nomor HP Indonesia yang valid (mis. 0812xxxx).",
  });

const emailSchema = z
  .union([z.literal(""), z.email({ message: "Format email tidak valid." })])
  .optional();

const emergencyContactSchema = z
  .string()
  .trim()
  .max(200, { message: "Kontak darurat terlalu panjang." })
  .optional();

export const createTenantSchema = z.object({
  fullName: fullNameSchema,
  phone: phoneSchema,
  email: emailSchema,
  emergencyContact: emergencyContactSchema,
});

export const updateTenantSchema = z.object({
  id: z.uuid({ message: "Penyewa tidak valid." }),
  fullName: fullNameSchema,
  phone: phoneSchema,
  email: emailSchema,
  emergencyContact: emergencyContactSchema,
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
