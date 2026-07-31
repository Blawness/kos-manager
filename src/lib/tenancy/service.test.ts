import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import {
  getActiveTenancyForRoom,
  getRoomByIdForOrg,
  getTenancyByIdForOrg,
} from "@/lib/db/queries";
import {
  account,
  invoice,
  invoiceItem,
  organization,
  payment,
  property,
  room,
  session,
  tenancy,
  tenant,
  user,
} from "@/lib/db/schema";
import { createTenancyForOrg, endTenancyForOrg } from "@/lib/tenancy/service";

/**
 * Integration tests for the tenancy lifecycle service against the dev DB.
 *
 * Proves the two invariants the brief requires:
 *   1. A second ACTIVE tenancy on the same room is rejected.
 *   2. Checkout returns the room to `vacant` while the tenancy row is preserved
 *      with status `ended`.
 *
 * Uses a unique run id and tears down only its own rows so the dev seed data is
 * left intact (mirrors `queries.test.ts`).
 */

const RUN = randomUUID().slice(0, 8);

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

let orgId: string;
let roomId: string;
let tenantAId: string;
let tenantBId: string;

beforeAll(async () => {
  const ownerUserId = randomUUID();
  await db.insert(user).values({
    id: ownerUserId,
    name: `Owner ${RUN}`,
    email: `owner-${RUN}@tenancy.test.local`,
    role: "owner",
  });
  createdUserIds.push(ownerUserId);

  const [org] = await db
    .insert(organization)
    .values({ name: `Org ${RUN}`, ownerUserId })
    .returning();
  createdOrgIds.push(org.id);
  orgId = org.id;

  const [prop] = await db
    .insert(property)
    .values({ organizationId: org.id, name: `Prop ${RUN}` })
    .returning();

  const [rm] = await db
    .insert(room)
    .values({
      organizationId: org.id,
      propertyId: prop.id,
      label: `T-${RUN}`,
      monthlyRent: 1_500_000,
    })
    .returning();
  roomId = rm.id;

  const [tA] = await db
    .insert(tenant)
    .values({
      organizationId: org.id,
      fullName: `Penyewa A ${RUN}`,
      phone: "+6281200000001",
    })
    .returning();
  tenantAId = tA.id;

  const [tB] = await db
    .insert(tenant)
    .values({
      organizationId: org.id,
      fullName: `Penyewa B ${RUN}`,
      phone: "+6281200000002",
    })
    .returning();
  tenantBId = tB.id;
});

afterAll(async () => {
  if (createdOrgIds.length > 0) {
    await db
      .delete(payment)
      .where(inArray(payment.organizationId, createdOrgIds));
    await db
      .delete(invoiceItem)
      .where(inArray(invoiceItem.organizationId, createdOrgIds));
    await db
      .delete(invoice)
      .where(inArray(invoice.organizationId, createdOrgIds));
    await db
      .delete(tenancy)
      .where(inArray(tenancy.organizationId, createdOrgIds));
    await db
      .delete(tenant)
      .where(inArray(tenant.organizationId, createdOrgIds));
    await db.delete(room).where(inArray(room.organizationId, createdOrgIds));
    await db
      .delete(property)
      .where(inArray(property.organizationId, createdOrgIds));
    await db
      .delete(organization)
      .where(inArray(organization.id, createdOrgIds));
  }
  if (createdUserIds.length > 0) {
    await db.delete(session).where(inArray(session.userId, createdUserIds));
    await db.delete(account).where(inArray(account.userId, createdUserIds));
    await db.delete(user).where(inArray(user.id, createdUserIds));
  }
});

describe("createTenancyForOrg", () => {
  it("places a tenant, snapshots room rent, and flips the room to occupied", async () => {
    const { tenancy: created } = await createTenancyForOrg(orgId, {
      roomId,
      tenantId: tenantAId,
      startDate: "2025-01-01",
      dueDayOfMonth: 5,
      deposit: 500_000,
    });

    expect(created.status).toBe("active");
    expect(created.monthlyRent).toBe(1_500_000); // snapshot from the room
    expect(created.deposit).toBe(500_000);

    const roomAfter = await getRoomByIdForOrg(orgId, roomId);
    expect(roomAfter?.status).toBe("occupied");

    const active = await getActiveTenancyForRoom(orgId, roomId);
    expect(active?.id).toBe(created.id);
  });

  it("rejects a SECOND active tenancy on the same room", async () => {
    // The room now has an active tenancy from the previous test.
    await expect(
      createTenancyForOrg(orgId, {
        roomId,
        tenantId: tenantBId,
        startDate: "2025-02-01",
        dueDayOfMonth: 10,
        deposit: null,
      }),
    ).rejects.toBeInstanceOf(ActionError);

    // Still exactly one active tenancy, still tenant A.
    const active = await getActiveTenancyForRoom(orgId, roomId);
    expect(active?.tenantId).toBe(tenantAId);
  });
});

describe("endTenancyForOrg (checkout)", () => {
  it("returns the room to vacant and keeps the tenancy row as ended history", async () => {
    const active = await getActiveTenancyForRoom(orgId, roomId);
    expect(active).not.toBeNull();
    if (!active) throw new Error("expected an active tenancy");
    const tenancyId = active.id;

    const { tenancy: ended } = await endTenancyForOrg(orgId, tenancyId);
    expect(ended.status).toBe("ended");
    expect(ended.endDate).not.toBeNull();

    // Room is vacant again.
    const roomAfter = await getRoomByIdForOrg(orgId, roomId);
    expect(roomAfter?.status).toBe("vacant");

    // Tenancy row is PRESERVED (not deleted), just ended.
    const preserved = await getTenancyByIdForOrg(orgId, tenancyId);
    expect(preserved).not.toBeNull();
    expect(preserved?.status).toBe("ended");

    // No active tenancy remains on the room.
    expect(await getActiveTenancyForRoom(orgId, roomId)).toBeNull();
  });

  it("allows re-placing a new tenant once the room is vacant again", async () => {
    const { tenancy: rePlaced } = await createTenancyForOrg(orgId, {
      roomId,
      tenantId: tenantBId,
      startDate: "2025-03-01",
      dueDayOfMonth: 15,
      deposit: null,
    });
    expect(rePlaced.status).toBe("active");
    const roomAfter = await getRoomByIdForOrg(orgId, roomId);
    expect(roomAfter?.status).toBe("occupied");
  });
});
