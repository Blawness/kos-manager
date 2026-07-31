import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  account,
  invitation,
  organization,
  session,
  tenant,
  user,
} from "@/lib/db/schema";
import { acceptInvitation } from "@/lib/invitations/accept";
import {
  generateInvitationToken,
  invitationExpiresAt,
} from "@/lib/invitations/token";

/**
 * Integration test for the invitation acceptance flow (runs against the dev
 * DB). Verifies the happy path (tenant.userId linked, acceptedAt set), plus the
 * security-critical rejections: expired tokens and single-use (reuse) tokens.
 *
 * Every row created here uses a unique run id and is cleaned up afterwards so
 * the dev seed data is left intact. `acceptInvitation` creates a real Better
 * Auth user via `createTenantUser`, so created users/accounts/sessions are also
 * torn down (matched by the run-id email suffix).
 */

const RUN = randomUUID().slice(0, 8);
const PASSWORD = "password123";

const createdOrgIds: string[] = [];
const createdOwnerIds: string[] = [];

async function makeOrgWithTenant(tag: string) {
  const ownerUserId = randomUUID();
  await db.insert(user).values({
    id: ownerUserId,
    name: `Owner ${tag} ${RUN}`,
    email: `accept-owner-${tag}-${RUN}@test.local`,
    role: "owner",
  });
  createdOwnerIds.push(ownerUserId);

  const [org] = await db
    .insert(organization)
    .values({ name: `Org ${tag} ${RUN}`, ownerUserId })
    .returning();
  createdOrgIds.push(org.id);

  const [tn] = await db
    .insert(tenant)
    .values({
      organizationId: org.id,
      fullName: `Penyewa ${tag} ${RUN}`,
      phone: "+6281200000000",
      email: `accept-tenant-${tag}-${RUN}@test.local`,
    })
    .returning();

  return { orgId: org.id, tenant: tn };
}

async function makeInvitation(
  orgId: string,
  tenantId: string,
  email: string,
  opts?: { expiresAt?: Date },
) {
  const { token, tokenHash } = generateInvitationToken();
  const [inv] = await db
    .insert(invitation)
    .values({
      organizationId: orgId,
      tenantId,
      email,
      token: tokenHash,
      expiresAt: opts?.expiresAt ?? invitationExpiresAt(),
    })
    .returning();
  return { token, invitation: inv };
}

/** Removes any tenant user created for this run (by email suffix). */
async function cleanupTenantUsers() {
  const runUsers = await db
    .select({ id: user.id, email: user.email })
    .from(user);
  const ids = runUsers
    .filter(
      (u) =>
        u.email.startsWith("accept-tenant-") &&
        u.email.includes(`-${RUN}@test.local`),
    )
    .map((u) => u.id);
  if (ids.length > 0) {
    await db.delete(session).where(inArray(session.userId, ids));
    await db.delete(account).where(inArray(account.userId, ids));
    await db.delete(user).where(inArray(user.id, ids));
  }
}

beforeEach(async () => {
  // Unlink any tenant rows and drop tenant users from prior cases in this run.
  if (createdOrgIds.length > 0) {
    await db
      .update(tenant)
      .set({ userId: null })
      .where(inArray(tenant.organizationId, createdOrgIds));
  }
  await cleanupTenantUsers();
});

afterAll(async () => {
  await cleanupTenantUsers();
  if (createdOrgIds.length > 0) {
    await db
      .update(tenant)
      .set({ userId: null })
      .where(inArray(tenant.organizationId, createdOrgIds));
    await db
      .delete(invitation)
      .where(inArray(invitation.organizationId, createdOrgIds));
    await db
      .delete(tenant)
      .where(inArray(tenant.organizationId, createdOrgIds));
    await db
      .delete(organization)
      .where(inArray(organization.id, createdOrgIds));
  }
  if (createdOwnerIds.length > 0) {
    await db.delete(session).where(inArray(session.userId, createdOwnerIds));
    await db.delete(account).where(inArray(account.userId, createdOwnerIds));
    await db.delete(user).where(inArray(user.id, createdOwnerIds));
  }
});

describe("acceptInvitation", () => {
  it("links tenant.userId, sets acceptedAt, and creates a tenant-role user", async () => {
    const { orgId, tenant: tn } = await makeOrgWithTenant("ok");
    const { token, invitation: inv } = await makeInvitation(
      orgId,
      tn.id,
      tn.email as string,
    );

    const result = await acceptInvitation({ token, password: PASSWORD });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // tenant.userId linked to the created user.
    const [tenantAfter] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.id, tn.id));
    expect(tenantAfter.userId).toBe(result.userId);

    // invitation.acceptedAt set.
    const [invAfter] = await db
      .select()
      .from(invitation)
      .where(eq(invitation.id, inv.id));
    expect(invAfter.acceptedAt).not.toBeNull();

    // Created user has role "tenant".
    const [createdUser] = await db
      .select()
      .from(user)
      .where(eq(user.id, result.userId));
    expect(createdUser.role).toBe("tenant");
  });

  it("rejects an expired token (410) and does not create a user", async () => {
    const { orgId, tenant: tn } = await makeOrgWithTenant("exp");
    const { token } = await makeInvitation(orgId, tn.id, tn.email as string, {
      expiresAt: new Date(Date.now() - 60_000),
    });

    const result = await acceptInvitation({ token, password: PASSWORD });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(410);

    const [tenantAfter] = await db
      .select()
      .from(tenant)
      .where(eq(tenant.id, tn.id));
    expect(tenantAfter.userId).toBeNull();
  });

  it("rejects a reused token on the second acceptance (410)", async () => {
    const { orgId, tenant: tn } = await makeOrgWithTenant("reuse");
    const { token } = await makeInvitation(orgId, tn.id, tn.email as string);

    const first = await acceptInvitation({ token, password: PASSWORD });
    expect(first.ok).toBe(true);

    const second = await acceptInvitation({ token, password: PASSWORD });
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.status).toBe(410);
  });

  it("rejects a tampered/unknown token (400)", async () => {
    const { token } = generateInvitationToken();
    const result = await acceptInvitation({ token, password: PASSWORD });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(400);
  });
});
