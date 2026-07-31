import { z } from "zod";
import { parseRupiah } from "@/lib/money";
import { MAX_BULK_ROOMS } from "@/lib/rooms/labels";

/**
 * Room input schemas. `organizationId` is NEVER accepted from the client — it
 * is injected by `ownerActionClient`. `propertyId` IS accepted but every action
 * re-verifies it belongs to the session organization before use.
 *
 * Validation-only (no transforms): every field stays a string so `z.input` ===
 * `z.output`. The same schema drives the RHF resolver and the server action;
 * the action bodies do the authoritative coercion (`parseRupiah`, `Number`).
 */

/** Rupiah arrives as a formatted string (e.g. "1.500.000"); validated here,
 * parsed to integer rupiah inside the action via `parseRupiah`. */
const rentSchema = z
  .string()
  .trim()
  .min(1, { message: "Harga sewa wajib diisi." })
  .refine((v) => parseRupiah(v) !== null, {
    message: "Masukkan nominal rupiah yang valid.",
  })
  .refine((v) => (parseRupiah(v) ?? 0) > 0, {
    message: "Harga sewa harus lebih dari nol.",
  });

const labelSchema = z
  .string()
  .trim()
  .min(1, { message: "Label kamar wajib diisi." })
  .max(60, { message: "Label kamar terlalu panjang." });

const notesSchema = z
  .string()
  .trim()
  .max(1000, { message: "Catatan terlalu panjang." })
  .optional();

const roomStatusSchema = z.enum(["vacant", "occupied", "maintenance"], {
  message: "Status kamar tidak valid.",
});

const numericString = (message: string) =>
  z.string().trim().regex(/^\d+$/, { message });

export const createRoomSchema = z.object({
  propertyId: z.uuid({ message: "Properti tidak valid." }),
  label: labelSchema,
  monthlyRent: rentSchema,
  notes: notesSchema,
});

export const bulkCreateRoomsSchema = z
  .object({
    propertyId: z.uuid({ message: "Properti tidak valid." }),
    // Prefix may be empty (pure numbers), so no min length.
    prefix: z
      .string()
      .trim()
      .max(30, { message: "Awalan terlalu panjang." })
      .optional(),
    rangeStart: numericString("Awal rentang harus berupa angka."),
    rangeEnd: numericString("Akhir rentang harus berupa angka."),
    monthlyRent: rentSchema,
  })
  .refine((v) => Number(v.rangeEnd) >= Number(v.rangeStart), {
    message: "Akhir rentang tidak boleh lebih kecil dari awal rentang.",
    path: ["rangeEnd"],
  })
  .refine(
    (v) => Number(v.rangeEnd) - Number(v.rangeStart) + 1 <= MAX_BULK_ROOMS,
    {
      message: `Maksimal ${MAX_BULK_ROOMS} kamar per proses.`,
      path: ["rangeEnd"],
    },
  );

export const updateRoomSchema = z.object({
  id: z.uuid({ message: "Kamar tidak valid." }),
  label: labelSchema,
  monthlyRent: rentSchema,
  status: roomStatusSchema,
  notes: notesSchema,
});

export const deleteRoomSchema = z.object({
  id: z.uuid({ message: "Kamar tidak valid." }),
});

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type BulkCreateRoomsInput = z.infer<typeof bulkCreateRoomsSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
