import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { getInvoiceByIdForOrg, listInvoiceItemsForOrg } from "@/lib/db/queries";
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
import {
  generateInvoicesForOrg,
  markOverdueInvoices,
} from "@/lib/invoicing/generate";
import {
  addInvoiceItemForOrg,
  createManualInvoiceForOrg,
} from "@/lib/invoicing/manual";

/**
 * Integration tests for invoice generation + overdue + manual mutations against
 * the dev DB. Isolated by a unique run id; all rows are torn down in afterAll
 * so the seed data is left intact (mirrors the other *.test.ts suites).
 *
 * Proves the brief's gating invariants:
 *   1. Idempotency — running generate twice creates ZERO new invoices.
 *   2. Overdue transition — unpaid past-due → overdue; paid unchanged.
 *   3. Price snapshot — changing room.monthlyRent never mutates issued invoices.
 */

const RUN = randomUUID().slice(0, 8);
const ASOF = "2025-03-20"; // fixed reference date for deterministic periods

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

let orgId: string;
let roomId: string;
let tenancyId: string;
let monthlyRent: number;

beforeAll(async () => {
  const ownerUserId = randomUUID();
  await db.insert(user).values({
    id: ownerUserId,
    name: `Owner ${RUN}`,
    email: `owner-${RUN}@invoicing.test.local`,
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

  monthlyRent = 1_234_000;
  const [rm] = await db
    .insert(room)
    .values({
      organizationId: org.id,
      propertyId: prop.id,
      label: `INV-${RUN}`,
      monthlyRent,
    })
    .returning();
  roomId = rm.id;

  const [tn] = await db
    .insert(tenant)
    .values({
      organizationId: org.id,
      fullName: `Penyewa ${RUN}`,
      phone: "+6281200000009",
    })
    .returning();

  const [tc] = await db
    .insert(tenancy)
    .values({
      organizationId: org.id,
      roomId: rm.id,
      tenantId: tn.id,
      startDate: "2025-01-10",
      monthlyRent, // snapshot at placement
      dueDayOfMonth: 5,
      status: "active",
    })
    .returning();
  tenancyId = tc.id;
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

async function invoicesForOrg() {
  return db.select().from(invoice).where(eq(invoice.organizationId, orgId));
}

describe("generateInvoicesForOrg — idempotency", () => {
  it("creates one invoice + rent item for the active tenancy on the first run", async () => {
    const summary = await generateInvoicesForOrg(orgId, ASOF);
    expect(summary).toEqual({ created: 1, skipped: 0 });

    const rows = await invoicesForOrg();
    expect(rows).toHaveLength(1);
    const inv = rows[0];
    expect(inv.periodStart).toBe("2025-03-01");
    expect(inv.periodEnd).toBe("2025-03-31");
    expect(inv.dueDate).toBe("2025-03-05");
    expect(inv.totalAmount).toBe(monthlyRent);
    expect(inv.status).toBe("unpaid");

    const items = await listInvoiceItemsForOrg(orgId, inv.id);
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe("Sewa Maret 2025");
    expect(items[0].amount).toBe(monthlyRent);
  });

  it("creates ZERO new invoices on a second run (UNIQUE + onConflictDoNothing)", async () => {
    const before = await invoicesForOrg();
    const summary = await generateInvoicesForOrg(orgId, ASOF);
    expect(summary).toEqual({ created: 0, skipped: 1 });

    const after = await invoicesForOrg();
    expect(after).toHaveLength(before.length); // no duplication

    // Still exactly one rent item — the conflicting run left no orphan item.
    const items = await listInvoiceItemsForOrg(orgId, after[0].id);
    expect(items).toHaveLength(1);
  });
});

describe("price snapshot invariant", () => {
  it("does not mutate an issued invoice when room.monthlyRent changes", async () => {
    const [inv] = await invoicesForOrg();
    const before = await getInvoiceByIdForOrg(orgId, inv.id);
    const itemsBefore = await listInvoiceItemsForOrg(orgId, inv.id);

    // Landlord raises the room rent AFTER the invoice was issued.
    await db
      .update(room)
      .set({ monthlyRent: 9_999_000 })
      .where(eq(room.id, roomId));

    const after = await getInvoiceByIdForOrg(orgId, inv.id);
    const itemsAfter = await listInvoiceItemsForOrg(orgId, inv.id);

    expect(after?.totalAmount).toBe(before?.totalAmount);
    expect(after?.totalAmount).toBe(monthlyRent);
    expect(itemsAfter[0].amount).toBe(itemsBefore[0].amount);
    expect(itemsAfter[0].amount).toBe(monthlyRent);
  });
});

describe("markOverdueInvoices", () => {
  it("flips unpaid past-due invoices to overdue and leaves paid ones alone", async () => {
    const [inv] = await invoicesForOrg(); // unpaid, dueDate 2025-03-05

    // A separately issued, already-PAID invoice with a past due date.
    const [paidInv] = await db
      .insert(invoice)
      .values({
        organizationId: orgId,
        tenancyId,
        periodStart: "2025-02-01",
        periodEnd: "2025-02-28",
        dueDate: "2025-02-05",
        totalAmount: monthlyRent,
        status: "paid",
      })
      .returning();

    // asOf well past both due dates.
    const summary = await markOverdueInvoices("2025-03-31");
    expect(summary.updated).toBeGreaterThanOrEqual(1);

    const unpaidAfter = await getInvoiceByIdForOrg(orgId, inv.id);
    const paidAfter = await getInvoiceByIdForOrg(orgId, paidInv.id);
    expect(unpaidAfter?.status).toBe("overdue");
    expect(paidAfter?.status).toBe("paid"); // untouched
  });
});

describe("createManualInvoiceForOrg + addInvoiceItemForOrg", () => {
  it("creates a manual invoice whose total equals its single item", async () => {
    const created = await createManualInvoiceForOrg(orgId, {
      tenancyId,
      dueDate: "2025-03-25",
      description: "Denda keterlambatan",
      amount: 50_000,
    });
    expect(created.totalAmount).toBe(50_000);

    const items = await listInvoiceItemsForOrg(orgId, created.id);
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe("Denda keterlambatan");
  });

  it("recomputes totalAmount as the SUM of items when an item is added", async () => {
    const created = await createManualInvoiceForOrg(orgId, {
      tenancyId,
      dueDate: "2025-03-26",
      description: "Biaya perbaikan",
      amount: 100_000,
    });

    const updated = await addInvoiceItemForOrg(orgId, {
      invoiceId: created.id,
      description: "Biaya tambahan",
      amount: 25_000,
    });
    expect(updated.totalAmount).toBe(125_000);

    const items = await listInvoiceItemsForOrg(orgId, created.id);
    expect(items).toHaveLength(2);
  });

  it("rejects a manual invoice for a tenancy in another org", async () => {
    await expect(
      createManualInvoiceForOrg(randomUUID(), {
        tenancyId,
        dueDate: "2025-03-27",
        description: "Tidak sah",
        amount: 10_000,
      }),
    ).rejects.toThrow();
  });
});
