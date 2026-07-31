"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ActionError, ownerActionClient } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import { getTenantByIdForOrg } from "@/lib/db/queries";
import { tenant } from "@/lib/db/schema";
import { normalizePhoneToE164 } from "@/lib/phone";
import {
  createTenantSchema,
  updateTenantSchema,
} from "@/lib/validators/tenant";

export const createTenant = ownerActionClient
  .inputSchema(createTenantSchema)
  .action(async ({ parsedInput, ctx }) => {
    const phone = normalizePhoneToE164(parsedInput.phone);
    if (!phone) {
      throw new ActionError("Nomor HP tidak valid.");
    }

    const [created] = await db
      .insert(tenant)
      .values({
        organizationId: ctx.organizationId,
        fullName: parsedInput.fullName,
        phone,
        email: parsedInput.email?.trim() || null,
        emergencyContact: parsedInput.emergencyContact?.trim() || null,
      })
      .returning();

    revalidatePath("/tenants");
    return { tenant: created };
  });

export const updateTenant = ownerActionClient
  .inputSchema(updateTenantSchema)
  .action(async ({ parsedInput, ctx }) => {
    // Ownership guard: never trust the client id without a scope check.
    const existing = await getTenantByIdForOrg(
      ctx.organizationId,
      parsedInput.id,
    );
    if (!existing) {
      throw new ActionError("Penyewa tidak ditemukan.");
    }

    const phone = normalizePhoneToE164(parsedInput.phone);
    if (!phone) {
      throw new ActionError("Nomor HP tidak valid.");
    }

    const [updated] = await db
      .update(tenant)
      .set({
        fullName: parsedInput.fullName,
        phone,
        email: parsedInput.email?.trim() || null,
        emergencyContact: parsedInput.emergencyContact?.trim() || null,
      })
      .where(eq(tenant.id, existing.id))
      .returning();

    revalidatePath("/tenants");
    return { tenant: updated };
  });
