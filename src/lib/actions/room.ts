"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ActionError, ownerActionClient } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import {
  countActiveTenanciesForRoom,
  countTenanciesForRoom,
  getPropertyByIdForOrg,
  getRoomByIdForOrg,
  getRoomLabelsForProperty,
} from "@/lib/db/queries";
import { room } from "@/lib/db/schema";
import { parseRupiah } from "@/lib/money";
import { planBulkRoomLabels } from "@/lib/rooms/labels";
import { canSetRoomStatus } from "@/lib/rooms/status";
import {
  bulkCreateRoomsSchema,
  createRoomSchema,
  deleteRoomSchema,
  updateRoomSchema,
} from "@/lib/validators/room";

export const createRoom = ownerActionClient
  .inputSchema(createRoomSchema)
  .action(async ({ parsedInput, ctx }) => {
    // Ownership guard: the property must belong to the session org.
    const parent = await getPropertyByIdForOrg(
      ctx.organizationId,
      parsedInput.propertyId,
    );
    if (!parent) {
      throw new ActionError("Properti tidak ditemukan.");
    }

    const [created] = await db
      .insert(room)
      .values({
        organizationId: ctx.organizationId,
        propertyId: parent.id,
        label: parsedInput.label,
        monthlyRent: parseRupiah(parsedInput.monthlyRent) as number,
        notes: parsedInput.notes?.trim() || null,
        // status defaults to 'vacant' in the schema.
      })
      .returning();

    revalidatePath(`/properties/${parent.id}`);
    return { room: created };
  });

export const bulkCreateRooms = ownerActionClient
  .inputSchema(bulkCreateRoomsSchema)
  .action(async ({ parsedInput, ctx }) => {
    const parent = await getPropertyByIdForOrg(
      ctx.organizationId,
      parsedInput.propertyId,
    );
    if (!parent) {
      throw new ActionError("Properti tidak ditemukan.");
    }

    const existingLabels = await getRoomLabelsForProperty(
      ctx.organizationId,
      parent.id,
    );

    const { toCreate, skipped } = planBulkRoomLabels(
      {
        prefix: parsedInput.prefix?.trim() ?? "",
        rangeStart: Number(parsedInput.rangeStart),
        rangeEnd: Number(parsedInput.rangeEnd),
      },
      existingLabels,
    );

    if (toCreate.length === 0) {
      throw new ActionError(
        "Semua label pada rentang ini sudah ada. Tidak ada kamar baru yang dibuat.",
      );
    }

    const monthlyRent = parseRupiah(parsedInput.monthlyRent) as number;
    const inserted = await db
      .insert(room)
      .values(
        toCreate.map((label) => ({
          organizationId: ctx.organizationId,
          propertyId: parent.id,
          label,
          monthlyRent,
        })),
      )
      .returning();

    revalidatePath(`/properties/${parent.id}`);
    return {
      createdCount: inserted.length,
      skipped,
    };
  });

export const updateRoom = ownerActionClient
  .inputSchema(updateRoomSchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await getRoomByIdForOrg(
      ctx.organizationId,
      parsedInput.id,
    );
    if (!existing) {
      throw new ActionError("Kamar tidak ditemukan.");
    }

    // Guarded status transition — protect the occupied ↔ active-tenancy invariant.
    if (parsedInput.status !== existing.status) {
      const activeTenancies = await countActiveTenanciesForRoom(
        ctx.organizationId,
        existing.id,
      );
      const transition = canSetRoomStatus({
        current: existing.status,
        next: parsedInput.status,
        hasActiveTenancy: activeTenancies > 0,
      });
      if (!transition.ok) {
        throw new ActionError(transition.reason);
      }
    }

    const [updated] = await db
      .update(room)
      .set({
        label: parsedInput.label,
        monthlyRent: parseRupiah(parsedInput.monthlyRent) as number,
        status: parsedInput.status,
        notes: parsedInput.notes?.trim() || null,
      })
      .where(eq(room.id, existing.id))
      .returning();

    revalidatePath(`/properties/${existing.propertyId}`);
    return { room: updated };
  });

export const deleteRoom = ownerActionClient
  .inputSchema(deleteRoomSchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await getRoomByIdForOrg(
      ctx.organizationId,
      parsedInput.id,
    );
    if (!existing) {
      throw new ActionError("Kamar tidak ditemukan.");
    }

    // Rule (chosen, consistent): refuse deletion when ANY tenancy (active or
    // historical) references this room. Tenancies anchor invoices/payments, so
    // deleting the room would orphan financial history. End tenancies elsewhere;
    // rooms with no history can be removed.
    const tenancyCount = await countTenanciesForRoom(
      ctx.organizationId,
      existing.id,
    );
    if (tenancyCount > 0) {
      throw new ActionError(
        "Kamar memiliki riwayat penyewaan dan tidak dapat dihapus.",
      );
    }

    await db.delete(room).where(eq(room.id, existing.id));

    revalidatePath(`/properties/${existing.propertyId}`);
    return { id: existing.id };
  });
