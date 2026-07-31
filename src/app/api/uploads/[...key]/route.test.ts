import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth, createTenantUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  account,
  invoice,
  organization,
  payment,
  property,
  room,
  session,
  tenancy,
  tenant,
  user,
} from "@/lib/db/schema";
import { storage } from "@/lib/storage";
import { GET } from "./route";

/**
 * Authorization tests for GET /api/uploads/[...key]. The route serves private
 * payment proofs, so the entitlement decision (owner-of-org OR tenant-owner of
 * the invoice, else 404) is load-bearing: a regression that authorized a
 * wrong-org owner or a wrong tenant would leak private files.
 *
 * The first describe block covers the unauthenticated + malformed-key
 * boundaries (no session needed). The second exercises the real entitlement
 * branches end-to-end against the dev DB with genuine Better Auth sessions and
 * a real stored proof file. Sessions are established exactly as in production —
 * via `auth.api.signUpEmail` / `signInEmail`, then reading back the
 * `better-auth.session_token` cookie — never a hand-rolled mock. All rows and
 * files created here use a unique run id and are removed in afterAll.
 */

const RUN = randomUUID().slice(0, 8);
const PASSWORD = "correct-horse-battery-staple";
const PROOF_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a]);

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];

const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads");

/** Extracts the `better-auth.session_token=...` cookie pair from Set-Cookie. */
function sessionCookie(headers: Headers): string {
  const pair = headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .find((c) => c.startsWith("better-auth.session_token="));
  if (!pair) {
    throw new Error("no session cookie in Set-Cookie headers");
  }
  return pair;
}

/** Builds a route request that carries the given session cookie. */
function reqWithCookie(key: string, cookie: string) {
  return new Request(`http://localhost/api/uploads/${key}`, {
    headers: { cookie },
  });
}

function ctx(key: string) {
  return {
    params: Promise.resolve({ key: key.split("/") }),
  } as unknown as RouteContext<"/api/uploads/[...key]">;
}

type OrgFixture = {
  ownerUserId: string;
  ownerCookie: string;
  orgId: string;
  tenantUserId: string;
  tenantCookie: string;
  tenantId: string;
  invoiceId: string;
  /** Stored proof key: `<orgId>/<invoiceId>/<uuid>.jpg`. */
  proofKey: string;
};

/** Signs up an owner (auto-creates their org) and returns id + session cookie. */
async function createOwner(tag: string): Promise<{
  userId: string;
  cookie: string;
  orgId: string;
}> {
  const email = `owner-${tag}-${RUN}@test.local`;
  const { headers, response } = await auth.api.signUpEmail({
    body: {
      email,
      password: PASSWORD,
      name: `Owner ${tag} ${RUN}`,
      businessName: `Org ${tag} ${RUN}`,
    },
    returnHeaders: true,
  });
  const userId = response.user.id;
  createdUserIds.push(userId);

  const [org] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(inArray(organization.ownerUserId, [userId]))
    .limit(1);
  createdOrgIds.push(org.id);

  return { userId, cookie: sessionCookie(headers), orgId: org.id };
}

/** Creates a tenant user, links a tenant row in the org, and signs them in. */
async function createTenant(
  tag: string,
  orgId: string,
): Promise<{ userId: string; cookie: string; tenantId: string }> {
  const email = `tenant-${tag}-${RUN}@test.local`;
  const userId = await createTenantUser({
    email,
    password: PASSWORD,
    name: `Tenant ${tag} ${RUN}`,
  });
  createdUserIds.push(userId);

  const [tn] = await db
    .insert(tenant)
    .values({
      organizationId: orgId,
      userId,
      fullName: `Penyewa ${tag}`,
      phone: "+6281200000000",
    })
    .returning();

  const { headers } = await auth.api.signInEmail({
    body: { email, password: PASSWORD },
    returnHeaders: true,
  });

  return { userId, cookie: sessionCookie(headers), tenantId: tn.id };
}

/** Builds a full org: owner + tenant + room/tenancy/invoice + a stored proof. */
async function createOrgFixture(tag: string): Promise<OrgFixture> {
  const owner = await createOwner(tag);
  const tenantInfo = await createTenant(tag, owner.orgId);

  const [prop] = await db
    .insert(property)
    .values({ organizationId: owner.orgId, name: `Prop ${tag}` })
    .returning();

  const [rm] = await db
    .insert(room)
    .values({
      organizationId: owner.orgId,
      propertyId: prop.id,
      label: `${tag}-01`,
      monthlyRent: 1_000_000,
    })
    .returning();

  const [tc] = await db
    .insert(tenancy)
    .values({
      organizationId: owner.orgId,
      roomId: rm.id,
      tenantId: tenantInfo.tenantId,
      startDate: "2025-01-01",
      monthlyRent: 1_000_000,
      dueDayOfMonth: 5,
    })
    .returning();

  const [inv] = await db
    .insert(invoice)
    .values({
      organizationId: owner.orgId,
      tenancyId: tc.id,
      periodStart: "2025-01-01",
      periodEnd: "2025-01-31",
      dueDate: "2025-01-05",
      totalAmount: 1_000_000,
    })
    .returning();

  // Store a real proof file via the adapter (mirrors the payment upload flow).
  const { key } = await storage.saveProof({
    file: new File([PROOF_BYTES], `${tag}.jpg`, { type: "image/jpeg" }),
    organizationId: owner.orgId,
    invoiceId: inv.id,
  });

  await db.insert(payment).values({
    organizationId: owner.orgId,
    invoiceId: inv.id,
    amount: 1_000_000,
    paidAt: "2025-01-03",
    method: "transfer",
    proofFileUrl: `/api/uploads/${key}`,
    status: "pending",
    recordedByUserId: tenantInfo.userId,
  });

  return {
    ownerUserId: owner.userId,
    ownerCookie: owner.cookie,
    orgId: owner.orgId,
    tenantUserId: tenantInfo.userId,
    tenantCookie: tenantInfo.cookie,
    tenantId: tenantInfo.tenantId,
    invoiceId: inv.id,
    proofKey: key,
  };
}

let A: OrgFixture;
let B: OrgFixture;
// A second tenant inside org A who does NOT own invoice A.
let otherTenantA: { userId: string; cookie: string; tenantId: string };

beforeAll(async () => {
  A = await createOrgFixture("A");
  B = await createOrgFixture("B");

  // A second tenant in org A, given their own room/tenancy/invoice so they are
  // a legitimate tenant of the org but never a tenant of invoice A.
  otherTenantA = await createTenant("A2", A.orgId);
  const [prop] = await db
    .insert(property)
    .values({ organizationId: A.orgId, name: "Prop A2" })
    .returning();
  const [rm] = await db
    .insert(room)
    .values({
      organizationId: A.orgId,
      propertyId: prop.id,
      label: "A2-01",
      monthlyRent: 1_000_000,
    })
    .returning();
  const [tc] = await db
    .insert(tenancy)
    .values({
      organizationId: A.orgId,
      roomId: rm.id,
      tenantId: otherTenantA.tenantId,
      startDate: "2025-02-01",
      monthlyRent: 1_000_000,
      dueDayOfMonth: 5,
    })
    .returning();
  await db.insert(invoice).values({
    organizationId: A.orgId,
    tenancyId: tc.id,
    periodStart: "2025-02-01",
    periodEnd: "2025-02-28",
    dueDate: "2025-02-05",
    totalAmount: 1_000_000,
  });
});

afterAll(async () => {
  if (createdOrgIds.length > 0) {
    await db
      .delete(payment)
      .where(inArray(payment.organizationId, createdOrgIds));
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
    // Remove the stored proof files this suite wrote.
    for (const orgId of createdOrgIds) {
      await rm(path.join(UPLOADS_ROOT, orgId), {
        recursive: true,
        force: true,
      });
    }
  }
  if (createdUserIds.length > 0) {
    await db.delete(session).where(inArray(session.userId, createdUserIds));
    await db.delete(account).where(inArray(account.userId, createdUserIds));
    await db.delete(tenant).where(inArray(tenant.userId, createdUserIds));
    await db.delete(user).where(inArray(user.id, createdUserIds));
  }
});

describe("GET /api/uploads/[...key] — boundaries (no session)", () => {
  function anonReq() {
    return new Request("http://localhost/api/uploads/org/invoice/file.jpg");
  }

  it("returns 404 for an unauthenticated request", async () => {
    const res = await GET(anonReq(), ctx("org/invoice/file.jpg"));
    expect(res.status).toBe(404);
  });

  it("returns 404 for a malformed key (too few segments)", async () => {
    const res = await GET(anonReq(), ctx("only-one"));
    expect(res.status).toBe(404);
  });

  it("never leaks file bytes to an unauthorized caller", async () => {
    const res = await GET(anonReq(), ctx("org/invoice/file.jpg"));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});

describe("GET /api/uploads/[...key] — entitlement", () => {
  it("serves the file (200) to the owner of the invoice's org", async () => {
    const res = await GET(
      reqWithCookie(A.proofKey, A.ownerCookie),
      ctx(A.proofKey),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/jpeg");
    expect(res.headers.get("Content-Length")).toBe(String(PROOF_BYTES.length));
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const body = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(body)).toEqual(Array.from(PROOF_BYTES));
  });

  it("returns 404 to an owner of a DIFFERENT org", async () => {
    const res = await GET(
      reqWithCookie(A.proofKey, B.ownerCookie),
      ctx(A.proofKey),
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toHaveProperty("error");
  });

  it("serves the file (200) to the tenant who owns the invoice", async () => {
    const res = await GET(
      reqWithCookie(A.proofKey, A.tenantCookie),
      ctx(A.proofKey),
    );
    expect(res.status).toBe(200);
    const body = new Uint8Array(await res.arrayBuffer());
    expect(Array.from(body)).toEqual(Array.from(PROOF_BYTES));
  });

  it("returns 404 to a tenant of the same org who does NOT own the invoice", async () => {
    const res = await GET(
      reqWithCookie(A.proofKey, otherTenantA.cookie),
      ctx(A.proofKey),
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toHaveProperty("error");
  });

  it("returns 404 to a tenant of a DIFFERENT org", async () => {
    const res = await GET(
      reqWithCookie(A.proofKey, B.tenantCookie),
      ctx(A.proofKey),
    );
    expect(res.status).toBe(404);
  });
});
