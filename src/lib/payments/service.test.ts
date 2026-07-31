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
  confirmPaymentForOrg,
  recordPaymentForOrg,
  rejectPaymentForOrg,
  submitPaymentProofForTenant,
} from "@/lib/payments/service";

/**
 * Integration + isolation tests for the payment service against the dev DB.
 *
 * Pins the core money rule (paid ONLY when SUM confirmed >= total), the audit
 * immutability (rejected rows are kept, never deleted), and the org/tenant
 * scoping on every invoiceId/paymentId. All rows use a unique run id and are
 * removed in afterAll so seed data is left intact.
 */

const RUN = randomUUID().slice(0, 8);
// Reference dates: asOf < dueDate so a not-fully-paid invoice stays
// unpaid/partial rather than flipping to overdue.
const AS_OF = "2025-06-01";
const DUE_DATE = "2025-12-31";
const TOTAL = 1_000_000;

type Fixture = {
  ownerUserId: string;
  tenantUserId: string;
  orgId: string;
  tenantId: string;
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
      email: `pay-owner-${tag}-${RUN}@test.local`,
      role: "owner",
    },
    {
      id: tenantUserId,
      name: `Tenant ${tag} ${RUN}`,
      email: `pay-tenant-${tag}-${RUN}@test.local`,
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
      monthlyRent: TOTAL,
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
      monthlyRent: TOTAL,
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
      dueDate: DUE_DATE,
      totalAmount: TOTAL,
      status: "unpaid",
    })
    .returning();

  return {
    ownerUserId,
    tenantUserId,
    orgId: org.id,
    tenantId: tn.id,
    invoiceId: inv.id,
  };
}

async function invoiceStatus(invoiceId: string): Promise<string> {
  const [row] = await db
    .select({ status: invoice.status })
    .from(invoice)
    .where(eq(invoice.id, invoiceId))
    .limit(1);
  return row.status;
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

describe("submitPaymentProofForTenant", () => {
  it("creates a pending payment and does NOT make the invoice paid", async () => {
    const created = await submitPaymentProofForTenant(
      A.orgId,
      A.tenantId,
      A.tenantUserId,
      AS_OF,
      {
        invoiceId: A.invoiceId,
        amount: TOTAL, // even a full-amount proof stays pending
        paidAt: AS_OF,
        proofFileUrl: "/api/uploads/x/y/z.jpg",
      },
    );

    expect(created.status).toBe("pending");
    expect(created.method).toBe("transfer");
    expect(created.recordedByUserId).toBe(A.tenantUserId);
    expect(created.confirmedByUserId).toBeNull();
    // Pending money is never counted → invoice not paid.
    expect(await invoiceStatus(A.invoiceId)).not.toBe("paid");
  });

  it("confirming that pending proof recomputes the invoice to paid", async () => {
    // The pending full-amount proof from the previous test is confirmed here.
    const [pending] = await db
      .select()
      .from(payment)
      .where(eq(payment.invoiceId, A.invoiceId))
      .limit(1);

    const confirmed = await confirmPaymentForOrg(
      A.orgId,
      A.ownerUserId,
      AS_OF,
      pending.id,
    );

    expect(confirmed.status).toBe("confirmed");
    expect(confirmed.confirmedByUserId).toBe(A.ownerUserId);
    expect(confirmed.confirmedAt).toBeInstanceOf(Date);
    expect(await invoiceStatus(A.invoiceId)).toBe("paid");
  });
});

describe("cumulative confirmed partials", () => {
  it("two confirmed partials crossing the total make the invoice paid", async () => {
    const f = await createFixture("P");

    // First confirmed partial: 600k < 1,000,000 → partial.
    await recordPaymentForOrg(f.orgId, f.ownerUserId, AS_OF, {
      invoiceId: f.invoiceId,
      amount: 600_000,
      paidAt: AS_OF,
      method: "cash",
    });
    expect(await invoiceStatus(f.invoiceId)).toBe("partial");

    // Second confirmed partial: 600k + 400k = total → paid.
    await recordPaymentForOrg(f.orgId, f.ownerUserId, AS_OF, {
      invoiceId: f.invoiceId,
      amount: 400_000,
      paidAt: AS_OF,
      method: "cash",
    });
    expect(await invoiceStatus(f.invoiceId)).toBe("paid");
  });
});

describe("rejectPaymentForOrg", () => {
  it("does not count the payment and keeps the row (immutable audit trail)", async () => {
    const f = await createFixture("R");

    const proof = await submitPaymentProofForTenant(
      f.orgId,
      f.tenantId,
      f.tenantUserId,
      AS_OF,
      {
        invoiceId: f.invoiceId,
        amount: TOTAL,
        paidAt: AS_OF,
        proofFileUrl: "/api/uploads/x/y/z.jpg",
      },
    );

    const rejected = await rejectPaymentForOrg(
      f.orgId,
      f.ownerUserId,
      AS_OF,
      proof.id,
      "Nominal tidak sesuai",
    );

    expect(rejected.status).toBe("rejected");
    expect(rejected.rejectionReason).toBe("Nominal tidak sesuai");
    // Rejected money is not counted → invoice not paid.
    expect(await invoiceStatus(f.invoiceId)).not.toBe("paid");

    // The row still exists — nothing was deleted.
    const [stillThere] = await db
      .select()
      .from(payment)
      .where(eq(payment.id, proof.id))
      .limit(1);
    expect(stillThere).toBeDefined();
    expect(stillThere.status).toBe("rejected");
  });
});

describe("recordPaymentForOrg (cash)", () => {
  it("creates a confirmed payment immediately", async () => {
    const f = await createFixture("C");

    const created = await recordPaymentForOrg(f.orgId, f.ownerUserId, AS_OF, {
      invoiceId: f.invoiceId,
      amount: TOTAL,
      paidAt: AS_OF,
      method: "cash",
    });

    expect(created.status).toBe("confirmed");
    expect(created.method).toBe("cash");
    expect(created.recordedByUserId).toBe(f.ownerUserId);
    expect(created.confirmedByUserId).toBe(f.ownerUserId);
    expect(created.confirmedAt).toBeInstanceOf(Date);
    expect(await invoiceStatus(f.invoiceId)).toBe("paid");
  });
});

describe("isolation", () => {
  it("a tenant cannot submit a proof for another tenant's invoice", async () => {
    // Tenant B submits against A's invoice within A's org → rejected.
    await expect(
      submitPaymentProofForTenant(A.orgId, B.tenantId, B.tenantUserId, AS_OF, {
        invoiceId: A.invoiceId,
        amount: TOTAL,
        paidAt: AS_OF,
        proofFileUrl: "/api/uploads/x/y/z.jpg",
      }),
    ).rejects.toBeInstanceOf(ActionError);
  });

  it("owner org A cannot confirm a payment on org B's invoice", async () => {
    // Create a pending proof on B's invoice.
    const bProof = await submitPaymentProofForTenant(
      B.orgId,
      B.tenantId,
      B.tenantUserId,
      AS_OF,
      {
        invoiceId: B.invoiceId,
        amount: TOTAL,
        paidAt: AS_OF,
        proofFileUrl: "/api/uploads/x/y/z.jpg",
      },
    );

    // Owner A (org A) tries to confirm B's payment → not found (scoped away).
    await expect(
      confirmPaymentForOrg(A.orgId, A.ownerUserId, AS_OF, bProof.id),
    ).rejects.toBeInstanceOf(ActionError);

    // And B's payment is still pending — A's attempt had no effect.
    const [row] = await db
      .select()
      .from(payment)
      .where(eq(payment.id, bProof.id))
      .limit(1);
    expect(row.status).toBe("pending");
  });

  it("owner org A cannot reject a payment on org B's invoice", async () => {
    const [bPending] = await db
      .select()
      .from(payment)
      .where(eq(payment.invoiceId, B.invoiceId))
      .limit(1);

    await expect(
      rejectPaymentForOrg(A.orgId, A.ownerUserId, AS_OF, bPending.id, "x"),
    ).rejects.toBeInstanceOf(ActionError);
  });
});
