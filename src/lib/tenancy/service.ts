import { and, eq } from "drizzle-orm";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import { room, tenancy, tenant } from "@/lib/db/schema";

/**
 * Tenancy lifecycle service — the atomic, org-scoped core behind the tenancy
 * server actions. Kept separate from the action wrappers so the multi-table
 * transactions (and their ownership + invariant guards) are unit-testable
 * against the dev DB without a session (see `tenancy.service.test.ts`).
 *
 * Every function REQUIRES an `organizationId` and re-verifies that every
 * client-supplied id belongs to it before writing.
 */

/** Today's date (YYYY-MM-DD) in Asia/Jakarta — the app's reference timezone. */
export function todayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export type CreateTenancyArgs = {
  roomId: string;
  tenantId: string;
  startDate: string;
  dueDayOfMonth: number;
  deposit: number | null;
};

/**
 * Places a tenant into a vacant room, atomically. Within one transaction we
 * lock & re-verify the room (owned by `organizationId`, still vacant, no active
 * tenancy), verify the tenant belongs to the org, snapshot the room's rent onto
 * the tenancy, insert the active tenancy, and flip the room to `occupied`. A
 * `FOR UPDATE` lock on the room row serializes concurrent placements so a room
 * can never gain two active tenancies.
 */
export function createTenancyForOrg(
  organizationId: string,
  args: CreateTenancyArgs,
) {
  return db.transaction(async (tx) => {
    // Ownership guard + row lock: the room must belong to the session org.
    const [targetRoom] = await tx
      .select()
      .from(room)
      .where(
        and(eq(room.id, args.roomId), eq(room.organizationId, organizationId)),
      )
      .for("update")
      .limit(1);
    if (!targetRoom) {
      throw new ActionError("Kamar tidak ditemukan.");
    }

    // Ownership guard: the tenant must belong to the session org.
    const [targetTenant] = await tx
      .select()
      .from(tenant)
      .where(
        and(
          eq(tenant.id, args.tenantId),
          eq(tenant.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!targetTenant) {
      throw new ActionError("Penyewa tidak ditemukan.");
    }

    if (targetRoom.status !== "vacant") {
      throw new ActionError(
        "Kamar tidak kosong. Hanya kamar berstatus kosong yang dapat ditempati.",
      );
    }

    // Defense in depth: reject if an active tenancy already exists, even if the
    // room status was somehow out of sync.
    const [activeExisting] = await tx
      .select({ id: tenancy.id })
      .from(tenancy)
      .where(
        and(
          eq(tenancy.organizationId, organizationId),
          eq(tenancy.roomId, targetRoom.id),
          eq(tenancy.status, "active"),
        ),
      )
      .limit(1);
    if (activeExisting) {
      throw new ActionError("Kamar ini sudah memiliki penyewaan aktif.");
    }

    const [createdTenancy] = await tx
      .insert(tenancy)
      .values({
        organizationId,
        roomId: targetRoom.id,
        tenantId: targetTenant.id,
        startDate: args.startDate,
        monthlyRent: targetRoom.monthlyRent, // snapshot rent at placement
        dueDayOfMonth: args.dueDayOfMonth,
        deposit: args.deposit,
        status: "active",
      })
      .returning();

    await tx
      .update(room)
      .set({ status: "occupied" })
      .where(eq(room.id, targetRoom.id));

    return { tenancy: createdTenancy, propertyId: targetRoom.propertyId };
  });
}

/**
 * Checks a tenant out, atomically. Within one transaction we re-verify the
 * tenancy (owned by `organizationId`, still active), set its `endDate` +
 * `ended` status, and return the room to `vacant`. The tenancy row is preserved
 * as history — never deleted.
 */
export function endTenancyForOrg(organizationId: string, tenancyId: string) {
  return db.transaction(async (tx) => {
    const [targetTenancy] = await tx
      .select()
      .from(tenancy)
      .where(
        and(
          eq(tenancy.id, tenancyId),
          eq(tenancy.organizationId, organizationId),
        ),
      )
      .limit(1);
    if (!targetTenancy) {
      throw new ActionError("Penyewaan tidak ditemukan.");
    }
    if (targetTenancy.status !== "active") {
      throw new ActionError("Penyewaan ini sudah berakhir.");
    }

    const [endedTenancy] = await tx
      .update(tenancy)
      .set({ status: "ended", endDate: todayInJakarta() })
      .where(eq(tenancy.id, targetTenancy.id))
      .returning();

    // Return the room to vacant (scoped to the org for safety).
    await tx
      .update(room)
      .set({ status: "vacant" })
      .where(
        and(
          eq(room.id, targetTenancy.roomId),
          eq(room.organizationId, organizationId),
        ),
      );

    const [roomRow] = await tx
      .select({ propertyId: room.propertyId })
      .from(room)
      .where(eq(room.id, targetTenancy.roomId))
      .limit(1);

    return { tenancy: endedTenancy, propertyId: roomRow?.propertyId };
  });
}
