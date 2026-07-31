import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  getDashboardSummaryForOrg,
  getRoomGridForOrg,
  listArrearsForOrg,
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

/**
 * Dashboard aggregation + isolation tests (run against the dev DB).
 *
 * Builds a controlled organization A (5 rooms in different statuses, invoices
 * across statuses/months, one pending proof) plus a second organization B, then
 * pins the exact numbers each dashboard aggregation must produce for a FIXED
 * `asOf`, and proves org A's dashboard never sees org B's data.
 *
 * All rows use a unique run id and are removed in afterAll so the dev seed data
 * is left intact. `asOf` is fixed so the assertions are deterministic and do
 * not depend on the real calendar date.
 */

const RUN = randomUUID().slice(0, 8);
const AS_OF = "2025-06-15";

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

type OrgA = {
  orgId: string;
  rooms: Record<string, string>; // label -> roomId
  invoices: {
    junOverdue: string;
    mayOverdue: string;
    junPaid: string;
    junUnpaidFuture: string;
  };
};

type OrgB = {
  orgId: string;
  roomId: string;
  invoiceId: string;
};

let A: OrgA;
let B: OrgB;

async function createOwnerOrg(tag: string): Promise<string> {
  const ownerUserId = randomUUID();
  await db.insert(user).values({
    id: ownerUserId,
    name: `Owner ${tag} ${RUN}`,
    email: `dash-owner-${tag}-${RUN}@test.local`,
    role: "owner",
  });
  createdUserIds.push(ownerUserId);
  const [org] = await db
    .insert(organization)
    .values({ name: `Dash Org ${tag} ${RUN}`, ownerUserId })
    .returning();
  createdOrgIds.push(org.id);
  return org.id;
}

async function addRoom(
  orgId: string,
  propertyId: string,
  label: string,
  status: "vacant" | "occupied" | "maintenance",
): Promise<string> {
  const [rm] = await db
    .insert(room)
    .values({
      organizationId: orgId,
      propertyId,
      label,
      monthlyRent: 1_000_000,
      status,
    })
    .returning();
  return rm.id;
}

async function addOccupiedTenancy(
  orgId: string,
  roomId: string,
  dueDay: number,
): Promise<string> {
  const [tn] = await db
    .insert(tenant)
    .values({
      organizationId: orgId,
      fullName: `Penyewa ${roomId.slice(0, 4)} ${RUN}`,
      phone: "+6281200000000",
    })
    .returning();
  const [tc] = await db
    .insert(tenancy)
    .values({
      organizationId: orgId,
      roomId,
      tenantId: tn.id,
      startDate: "2025-01-01",
      monthlyRent: 1_000_000,
      dueDayOfMonth: dueDay,
    })
    .returning();
  return tc.id;
}

async function addInvoice(
  orgId: string,
  tenancyId: string,
  opts: {
    periodStart: string;
    periodEnd: string;
    dueDate: string;
    totalAmount: number;
    status: "unpaid" | "partial" | "paid" | "overdue";
  },
): Promise<string> {
  const [inv] = await db
    .insert(invoice)
    .values({ organizationId: orgId, tenancyId, ...opts })
    .returning();
  return inv.id;
}

beforeAll(async () => {
  // ----- Organization A -----
  const orgAId = await createOwnerOrg("A");
  const ownerAId = createdUserIds[createdUserIds.length - 1];
  const [propA] = await db
    .insert(property)
    .values({ organizationId: orgAId, name: `Prop A ${RUN}` })
    .returning();

  // 5 rooms: 3 occupied, 1 vacant, 1 maintenance.
  const r1 = await addRoom(orgAId, propA.id, "A-01", "occupied");
  const r2 = await addRoom(orgAId, propA.id, "A-02", "occupied");
  const r3 = await addRoom(orgAId, propA.id, "A-03", "vacant");
  const r4 = await addRoom(orgAId, propA.id, "A-04", "maintenance");
  const r5 = await addRoom(orgAId, propA.id, "A-05", "occupied");

  // Room 1: active tenancy with a June overdue + a May overdue invoice.
  const tc1 = await addOccupiedTenancy(orgAId, r1, 5);
  const junOverdue = await addInvoice(orgAId, tc1, {
    periodStart: "2025-06-01",
    periodEnd: "2025-06-30",
    dueDate: "2025-06-05",
    totalAmount: 1_000_000,
    status: "overdue",
  });
  const mayOverdue = await addInvoice(orgAId, tc1, {
    periodStart: "2025-05-01",
    periodEnd: "2025-05-31",
    dueDate: "2025-05-05",
    totalAmount: 500_000,
    status: "overdue",
  });

  // Room 2: active tenancy fully paid this month + one pending proof.
  const tc2 = await addOccupiedTenancy(orgAId, r2, 5);
  const junPaid = await addInvoice(orgAId, tc2, {
    periodStart: "2025-06-01",
    periodEnd: "2025-06-30",
    dueDate: "2025-06-05",
    totalAmount: 900_000,
    status: "paid",
  });
  await db.insert(payment).values([
    {
      organizationId: orgAId,
      invoiceId: junPaid,
      amount: 900_000,
      paidAt: "2025-06-04",
      method: "transfer",
      status: "confirmed",
      recordedByUserId: ownerAId,
      confirmedByUserId: ownerAId,
      confirmedAt: new Date(),
    },
    {
      organizationId: orgAId,
      invoiceId: junPaid,
      amount: 100_000,
      paidAt: "2025-06-10",
      method: "transfer",
      status: "pending", // the single proof awaiting confirmation
      recordedByUserId: ownerAId,
    },
  ]);

  // Room 5: active tenancy with a June invoice unpaid, due in the future.
  const tc5 = await addOccupiedTenancy(orgAId, r5, 20);
  const junUnpaidFuture = await addInvoice(orgAId, tc5, {
    periodStart: "2025-06-01",
    periodEnd: "2025-06-30",
    dueDate: "2025-06-20",
    totalAmount: 1_300_000,
    status: "unpaid",
  });

  A = {
    orgId: orgAId,
    rooms: { "A-01": r1, "A-02": r2, "A-03": r3, "A-04": r4, "A-05": r5 },
    invoices: { junOverdue, mayOverdue, junPaid, junUnpaidFuture },
  };

  // ----- Organization B (isolation) -----
  const orgBId = await createOwnerOrg("B");
  const [propB] = await db
    .insert(property)
    .values({ organizationId: orgBId, name: `Prop B ${RUN}` })
    .returning();
  const rb = await addRoom(orgBId, propB.id, "B-01", "occupied");
  const tcb = await addOccupiedTenancy(orgBId, rb, 5);
  const invB = await addInvoice(orgBId, tcb, {
    periodStart: "2025-06-01",
    periodEnd: "2025-06-30",
    dueDate: "2025-06-05",
    totalAmount: 7_777_777,
    status: "overdue",
  });
  B = { orgId: orgBId, roomId: rb, invoiceId: invB };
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

describe("getDashboardSummaryForOrg", () => {
  it("counts rooms by status, sums current-month outstanding, counts pending proofs", async () => {
    const summary = await getDashboardSummaryForOrg(A.orgId, AS_OF);

    expect(summary.rooms).toEqual({
      total: 5,
      occupied: 3,
      vacant: 1,
      maintenance: 1,
    });

    // Only June outstanding invoices count: 1,000,000 (overdue) + 1,300,000
    // (unpaid). The May overdue (different month) and the June paid invoice
    // are both excluded.
    expect(summary.currentMonthUnpaidTotal).toBe(2_300_000);

    // One pending payment; the confirmed one is not counted.
    expect(summary.pendingProofCount).toBe(1);
  });
});

describe("listArrearsForOrg", () => {
  it("returns outstanding invoices sorted oldest-late-first with days late", async () => {
    const arrears = await listArrearsForOrg(A.orgId, AS_OF);

    // Only the 3 outstanding invoices (paid excluded), oldest due date first.
    expect(arrears.map((a) => a.invoiceId)).toEqual([
      A.invoices.mayOverdue, // 2025-05-05 → most days late
      A.invoices.junOverdue, // 2025-06-05
      A.invoices.junUnpaidFuture, // 2025-06-20 → not yet due
    ]);

    // Days late strictly decreasing, computed from AS_OF (2025-06-15).
    expect(arrears.map((a) => a.daysLate)).toEqual([41, 10, -5]);

    // Joined display fields are present.
    expect(arrears[0].totalAmount).toBe(500_000);
    expect(arrears[0].roomLabel).toBe("A-01");
    expect(arrears.every((a) => a.propertyName.startsWith("Prop A"))).toBe(
      true,
    );
  });
});

describe("getRoomGridForOrg", () => {
  it("maps occupied-arrears vs occupied-paid, plus vacant and maintenance", async () => {
    const grid = await getRoomGridForOrg(A.orgId);
    const tokenByLabel = new Map(grid.map((c) => [c.label, c.token]));

    // Occupied with an outstanding invoice → occupied-overdue.
    expect(tokenByLabel.get("A-01")).toBe("occupied-overdue");
    // Occupied but fully paid → occupied-paid.
    expect(tokenByLabel.get("A-02")).toBe("occupied-paid");
    // Vacant / maintenance pass through unchanged.
    expect(tokenByLabel.get("A-03")).toBe("vacant");
    expect(tokenByLabel.get("A-04")).toBe("maintenance");
    // Occupied with an unpaid (not-yet-due) invoice still counts as arrears.
    expect(tokenByLabel.get("A-05")).toBe("occupied-overdue");
  });

  it("filters the grid to a single property when propertyId is given", async () => {
    const grid = await getRoomGridForOrg(A.orgId, randomUUID());
    // A random (non-matching) property id yields an empty grid, never a leak.
    expect(grid).toEqual([]);
  });
});

describe("dashboard aggregations never cross organizations", () => {
  it("org A dashboard excludes org B's rooms, arrears, and totals", async () => {
    const [summaryA, arrearsA, gridA] = await Promise.all([
      getDashboardSummaryForOrg(A.orgId, AS_OF),
      listArrearsForOrg(A.orgId, AS_OF),
      getRoomGridForOrg(A.orgId),
    ]);

    // B's 7,777,777 invoice never bleeds into A's total or arrears list.
    expect(summaryA.currentMonthUnpaidTotal).toBe(2_300_000);
    expect(arrearsA.map((a) => a.invoiceId)).not.toContain(B.invoiceId);
    expect(gridA.map((c) => c.id)).not.toContain(B.roomId);
    expect(summaryA.rooms.total).toBe(5);

    // And B's own dashboard sees only B.
    const summaryB = await getDashboardSummaryForOrg(B.orgId, AS_OF);
    expect(summaryB.rooms.total).toBe(1);
    expect(summaryB.currentMonthUnpaidTotal).toBe(7_777_777);
  });
});
