"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ActionError, ownerActionClient } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import { countRoomsForProperty, getPropertyByIdForOrg } from "@/lib/db/queries";
import { property } from "@/lib/db/schema";
import {
  createPropertySchema,
  deletePropertySchema,
  updatePropertySchema,
} from "@/lib/validators/property";

export const createProperty = ownerActionClient
  .inputSchema(createPropertySchema)
  .action(async ({ parsedInput, ctx }) => {
    const [created] = await db
      .insert(property)
      .values({
        organizationId: ctx.organizationId,
        name: parsedInput.name,
        address: parsedInput.address?.trim() || null,
        notes: parsedInput.notes?.trim() || null,
      })
      .returning();

    revalidatePath("/properties");
    return { property: created };
  });

export const updateProperty = ownerActionClient
  .inputSchema(updatePropertySchema)
  .action(async ({ parsedInput, ctx }) => {
    // Ownership guard: never trust the client id without a scope check.
    const existing = await getPropertyByIdForOrg(
      ctx.organizationId,
      parsedInput.id,
    );
    if (!existing) {
      throw new ActionError("Properti tidak ditemukan.");
    }

    const [updated] = await db
      .update(property)
      .set({
        name: parsedInput.name,
        address: parsedInput.address?.trim() || null,
        notes: parsedInput.notes?.trim() || null,
      })
      .where(eq(property.id, existing.id))
      .returning();

    revalidatePath("/properties");
    revalidatePath(`/properties/${existing.id}`);
    return { property: updated };
  });

export const deleteProperty = ownerActionClient
  .inputSchema(deletePropertySchema)
  .action(async ({ parsedInput, ctx }) => {
    const existing = await getPropertyByIdForOrg(
      ctx.organizationId,
      parsedInput.id,
    );
    if (!existing) {
      throw new ActionError("Properti tidak ditemukan.");
    }

    const roomCount = await countRoomsForProperty(
      ctx.organizationId,
      existing.id,
    );
    if (roomCount > 0) {
      throw new ActionError(
        "Properti masih memiliki kamar. Hapus semua kamar terlebih dahulu.",
      );
    }

    await db.delete(property).where(eq(property.id, existing.id));

    revalidatePath("/properties");
    return { id: existing.id };
  });
