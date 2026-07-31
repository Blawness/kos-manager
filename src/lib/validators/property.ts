import { z } from "zod";

/**
 * Property input schemas. `organizationId` is NEVER accepted from the client —
 * it is injected by `ownerActionClient`.
 *
 * These schemas are validation-only (no transforms), so `z.input` === `z.output`.
 * That lets the same schema drive both the React Hook Form resolver and the
 * server action without a double-parse mismatch. The action bodies coalesce
 * blank optionals to `null` before writing.
 */

const nameSchema = z
  .string()
  .trim()
  .min(1, { message: "Nama properti wajib diisi." })
  .max(120, { message: "Nama properti terlalu panjang." });

const optionalText = z
  .string()
  .trim()
  .max(1000, { message: "Teks terlalu panjang." })
  .optional();

export const createPropertySchema = z.object({
  name: nameSchema,
  address: optionalText,
  notes: optionalText,
});

export const updatePropertySchema = z.object({
  id: z.uuid({ message: "Properti tidak valid." }),
  name: nameSchema,
  address: optionalText,
  notes: optionalText,
});

export const deletePropertySchema = z.object({
  id: z.uuid({ message: "Properti tidak valid." }),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
