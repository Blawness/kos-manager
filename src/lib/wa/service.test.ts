import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ActionError } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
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
  markInvoiceRemindedForOrg,
  updateOrgWaSettings,
} from "@/lib/wa/service";

/**
 * Integration + isolation tests for the WA reminder service against the dev DB.
 *
 * Pins that `updateOrgWaSettings` rejects unknown placeholders and saves valid
 * templates ONLY to the session org, and that `markInvoiceRemindedForOrg` is
 * strictly org-scoped — it can never stamp another org's invoice. Fixtures use
 * a unique run id and are removed in afterAll so seed data is left intact.
 */

const RUN = randomUUID().slice(0, 8);

type Fixture = {
  ownerUserId: string;
  tenantUserId: string;
  orgId: string;
  invoiceId: string;
};

const createdOrgIds: string[] = [];
const createdUserIds: string[] = [];

async function createFixture(tag: string): Promise<Fixture> {
  const ownerUserId = randomUUID();
  const tenantUserId = randomUUID();

  await db.insert(user).values([
    {
      id: ownerUserId,
      name: `Owner ${tag} ${RUN}`,
      email: `wa-owner-${tag}-${RUN}@test.local`,
      role: "owner",
    },
    {
      id: tenantUserId,
      name: `Tenant ${tag} ${RUN}`,
      email: `wa-tenant-${tag}-${RUN}@test.local`,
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
      status: "unpaid",
    })
    .returning();

  return {
    ownerUserId,
    tenantUserId,
    orgId: org.id,
    invoiceId: inv.id,
  };
}

async function readOrg(orgId: string) {
  const [row] = await db
    .select()
    .from(organization)
    .where(eq(organization.id, orgId))
    .limit(1);
  return row;
}

async function readInvoice(invoiceId: string) {
  const [row] = await db
    .select()
    .from(invoice)
    .where(eq(invoice.id, invoiceId))
    .limit(1);
  return row;
}

let A: Fixture;
let B: Fixture;

beforeAll(async () => {
  A = await createFixture("A");
  B = await createFixture("B");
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

describe("updateOrgWaSettings", () => {
  it("rejects a template with an unknown placeholder and does not write", async () => {
    await expect(
      updateOrgWaSettings(A.orgId, {
        waTemplate: "Halo {nama}, bayar di {alamat}.",
        paymentInstructions: "Transfer BCA 123.",
      }),
    ).rejects.toBeInstanceOf(ActionError);

    const org = await readOrg(A.orgId);
    expect(org.waTemplate).toBeNull();
    expect(org.paymentInstructions).toBeNull();
  });

  it("saves a valid template + instructions, scoped to the org", async () => {
    const updated = await updateOrgWaSettings(A.orgId, {
      waTemplate: "Halo {nama}, tagihan {kamar} {jumlah}.",
      paymentInstructions: "Transfer BCA 123.",
    });
    expect(updated.waTemplate).toBe("Halo {nama}, tagihan {kamar} {jumlah}.");
    expect(updated.paymentInstructions).toBe("Transfer BCA 123.");

    // Org B is untouched by A's update.
    const orgB = await readOrg(B.orgId);
    expect(orgB.waTemplate).toBeNull();
    expect(orgB.paymentInstructions).toBeNull();
  });
});

describe("markInvoiceRemindedForOrg", () => {
  it("stamps lastRemindedAt for an invoice in the org", async () => {
    const before = await readInvoice(B.invoiceId);
    expect(before.lastRemindedAt).toBeNull();

    const now = new Date();
    const updated = await markInvoiceRemindedForOrg(B.orgId, B.invoiceId, now);
    expect(updated.lastRemindedAt).not.toBeNull();

    const after = await readInvoice(B.invoiceId);
    expect(after.lastRemindedAt?.getTime()).toBe(now.getTime());
  });

  it("cannot mark an invoice belonging to another org", async () => {
    // Try to mark A's invoice while scoped to org B → refused, A untouched.
    await expect(
      markInvoiceRemindedForOrg(B.orgId, A.invoiceId, new Date()),
    ).rejects.toBeInstanceOf(ActionError);

    const invA = await readInvoice(A.invoiceId);
    expect(invA.lastRemindedAt).toBeNull();
  });
});
