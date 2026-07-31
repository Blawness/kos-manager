import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  countActiveTenanciesForRoom,
  countRoomsForProperty,
  countTenanciesForRoom,
  getInvoiceByIdForOrg,
  getInvoiceByIdForTenant,
  getInvoicesForOrg,
  getInvoicesForTenant,
  getPropertiesForOrg,
  getPropertyByIdForOrg,
  getRoomByIdForOrg,
  getRoomLabelsForProperty,
  getRoomsForOrg,
  getRoomsForProperty,
  listInvoicesForTenant,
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
 * Explicit tenant-isolation tests (run against the dev DB).
 *
 * Sets up two independent organizations (A and B) with minimal data, then
 * verifies that the org-scoped query helpers used by the action layer NEVER
 * leak data across organizations, and that the tenant access guard refuses to
 * return another tenant's invoice.
 *
 * All rows created here use a unique run id and are removed in afterAll so the
 * dev seed data is left intact.
 */

const RUN = randomUUID().slice(0, 8);

type Fixture = {
  ownerUserId: string;
  orgId: string;
  propertyId: string;
  roomId: string;
  tenantId: string;
  tenantUserId: string;
  tenancyId: string;
  invoiceId: string;
};

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

async function createOrgFixture(tag: string): Promise<Fixture> {
  const ownerUserId = randomUUID();
  const tenantUserId = randomUUID();

  await db.insert(user).values([
    {
      id: ownerUserId,
      name: `Owner ${tag} ${RUN}`,
      email: `owner-${tag}-${RUN}@test.local`,
      role: "owner",
    },
    {
      id: tenantUserId,
      name: `Tenant ${tag} ${RUN}`,
      email: `tenant-${tag}-${RUN}@test.local`,
      role: "tenant",
    },
  ]);
  createdUserIds.push(ownerUserId, tenantUserId);

  const [org] = await db
    .insert(organization)
    .values({ name: `Org ${tag} ${RUN}`, ownerUserId })
    .returning();
  createdOrgIds.push(org.id);

  const [prop] = await db
    .insert(property)
    .values({ organizationId: org.id, name: `Prop ${tag}` })
    .returning();

  const [rm] = await db
    .insert(room)
    .values({
      organizationId: org.id,
      propertyId: prop.id,
      label: `${tag}-01`,
      monthlyRent: 1_000_000,
    })
    .returning();

  const [tn] = await db
    .insert(tenant)
    .values({
      organizationId: org.id,
      userId: tenantUserId,
      fullName: `Penyewa ${tag}`,
      phone: "+6281200000000",
    })
    .returning();

  const [tc] = await db
    .insert(tenancy)
    .values({
      organizationId: org.id,
      roomId: rm.id,
      tenantId: tn.id,
      startDate: "2025-01-01",
      monthlyRent: 1_000_000,
      dueDayOfMonth: 5,
    })
    .returning();

  const [inv] = await db
    .insert(invoice)
    .values({
      organizationId: org.id,
      tenancyId: tc.id,
      periodStart: "2025-01-01",
      periodEnd: "2025-01-31",
      dueDate: "2025-01-05",
      totalAmount: 1_000_000,
    })
    .returning();

  return {
    ownerUserId,
    orgId: org.id,
    propertyId: prop.id,
    roomId: rm.id,
    tenantId: tn.id,
    tenantUserId,
    tenancyId: tc.id,
    invoiceId: inv.id,
  };
}

let A: Fixture;
let B: Fixture;

beforeAll(async () => {
  A = await createOrgFixture("A");
  B = await createOrgFixture("B");
});

afterAll(async () => {
  // FK-safe teardown limited to the rows this suite created.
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

describe("owner-scoped query helpers never cross organizations", () => {
  it("getPropertiesForOrg returns only the org's properties", async () => {
    const rows = await getPropertiesForOrg(A.orgId);
    expect(rows.map((r) => r.id)).toContain(A.propertyId);
    expect(rows.map((r) => r.id)).not.toContain(B.propertyId);
    expect(rows.every((r) => r.organizationId === A.orgId)).toBe(true);
  });

  it("getRoomsForOrg returns only the org's rooms", async () => {
    const rows = await getRoomsForOrg(A.orgId);
    expect(rows.map((r) => r.id)).toContain(A.roomId);
    expect(rows.map((r) => r.id)).not.toContain(B.roomId);
    expect(rows.every((r) => r.organizationId === A.orgId)).toBe(true);
  });

  it("getInvoicesForOrg returns only the org's invoices", async () => {
    const rows = await getInvoicesForOrg(A.orgId);
    expect(rows.map((r) => r.id)).toContain(A.invoiceId);
    expect(rows.map((r) => r.id)).not.toContain(B.invoiceId);
    expect(rows.every((r) => r.organizationId === A.orgId)).toBe(true);
  });

  it("getInvoiceByIdForOrg returns the invoice for its own org", async () => {
    const found = await getInvoiceByIdForOrg(A.orgId, A.invoiceId);
    expect(found?.id).toBe(A.invoiceId);
  });

  it("getInvoiceByIdForOrg returns null for another org's invoice", async () => {
    const leaked = await getInvoiceByIdForOrg(A.orgId, B.invoiceId);
    expect(leaked).toBeNull();
  });
});

describe("Phase 3.1 property/room ownership helpers", () => {
  it("getPropertyByIdForOrg returns the property for its own org", async () => {
    const found = await getPropertyByIdForOrg(A.orgId, A.propertyId);
    expect(found?.id).toBe(A.propertyId);
  });

  it("getPropertyByIdForOrg returns null for another org's property", async () => {
    const leaked = await getPropertyByIdForOrg(A.orgId, B.propertyId);
    expect(leaked).toBeNull();
  });

  it("getRoomByIdForOrg returns null for another org's room", async () => {
    expect(await getRoomByIdForOrg(A.orgId, A.roomId)).not.toBeNull();
    expect(await getRoomByIdForOrg(A.orgId, B.roomId)).toBeNull();
  });

  it("getRoomsForProperty is scoped to org + property", async () => {
    const rows = await getRoomsForProperty(A.orgId, A.propertyId);
    expect(rows.map((r) => r.id)).toEqual([A.roomId]);
    // Cross-org property id yields nothing even with A's org id.
    expect(await getRoomsForProperty(A.orgId, B.propertyId)).toEqual([]);
  });

  it("getRoomLabelsForProperty returns only that property's labels", async () => {
    const labels = await getRoomLabelsForProperty(A.orgId, A.propertyId);
    expect(labels).toEqual(["A-01"]);
  });

  it("countRoomsForProperty counts only the org's rooms", async () => {
    expect(await countRoomsForProperty(A.orgId, A.propertyId)).toBe(1);
    expect(await countRoomsForProperty(A.orgId, B.propertyId)).toBe(0);
  });

  it("countTenanciesForRoom / countActiveTenanciesForRoom are org-scoped", async () => {
    expect(await countTenanciesForRoom(A.orgId, A.roomId)).toBe(1);
    expect(await countActiveTenanciesForRoom(A.orgId, A.roomId)).toBe(1);
    // Another org may not observe A's room tenancies.
    expect(await countTenanciesForRoom(B.orgId, A.roomId)).toBe(0);
  });
});

describe("tenant access guard", () => {
  it("getInvoicesForTenant returns only that tenant's invoices", async () => {
    const rows = await getInvoicesForTenant(A.orgId, A.tenantId);
    expect(rows.map((r) => r.id)).toEqual([A.invoiceId]);
  });

  it("listInvoicesForTenant returns only that tenant's invoices", async () => {
    const rows = await listInvoicesForTenant(A.orgId, A.tenantId);
    expect(rows.map((r) => r.id)).toEqual([A.invoiceId]);
    expect(rows.every((r) => r.organizationId === A.orgId)).toBe(true);
  });

  it("listInvoicesForTenant refuses another org's tenant (empty)", async () => {
    // Tenant B belongs to org B; asking within org A must return nothing even
    // when passing B's tenant id.
    const leaked = await listInvoicesForTenant(A.orgId, B.tenantId);
    expect(leaked).toEqual([]);
    // And B's own invoice is never visible through A's scope.
    const scopedToA = await listInvoicesForTenant(A.orgId, A.tenantId);
    expect(scopedToA.map((r) => r.id)).not.toContain(B.invoiceId);
  });

  it("getInvoiceByIdForTenant returns the tenant's own invoice", async () => {
    const found = await getInvoiceByIdForTenant(
      A.orgId,
      A.tenantId,
      A.invoiceId,
    );
    expect(found?.id).toBe(A.invoiceId);
  });

  it("getInvoiceByIdForTenant refuses another org's invoice (null)", async () => {
    const leaked = await getInvoiceByIdForTenant(
      A.orgId,
      A.tenantId,
      B.invoiceId,
    );
    expect(leaked).toBeNull();
  });

  it("getInvoiceByIdForTenant refuses another tenant's invoice in same org (null)", async () => {
    // Add a second tenant + tenancy + invoice inside org A, owned by a
    // different tenant, and verify tenant A cannot read it.
    const [otherTenant] = await db
      .insert(tenant)
      .values({
        organizationId: A.orgId,
        fullName: `Penyewa lain ${RUN}`,
        phone: "+6281211111111",
      })
      .returning();
    const [otherTenancy] = await db
      .insert(tenancy)
      .values({
        organizationId: A.orgId,
        roomId: A.roomId,
        tenantId: otherTenant.id,
        startDate: "2025-02-01",
        monthlyRent: 1_000_000,
        dueDayOfMonth: 5,
      })
      .returning();
    const [otherInvoice] = await db
      .insert(invoice)
      .values({
        organizationId: A.orgId,
        tenancyId: otherTenancy.id,
        periodStart: "2025-02-01",
        periodEnd: "2025-02-28",
        dueDate: "2025-02-05",
        totalAmount: 1_000_000,
      })
      .returning();

    const leaked = await getInvoiceByIdForTenant(
      A.orgId,
      A.tenantId,
      otherInvoice.id,
    );
    expect(leaked).toBeNull();

    // Owner-scoped helper still sees it (belongs to the org).
    const ownerView = await getInvoiceByIdForOrg(A.orgId, otherInvoice.id);
    expect(ownerView?.id).toBe(otherInvoice.id);

    // Cleanup the extra rows created in this test.
    await db.delete(invoice).where(eq(invoice.id, otherInvoice.id));
    await db.delete(tenancy).where(eq(tenancy.id, otherTenancy.id));
    await db
      .delete(tenant)
      .where(
        and(eq(tenant.id, otherTenant.id), eq(tenant.organizationId, A.orgId)),
      );
  });
});
