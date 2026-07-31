import { and, eq, gt, isNull } from "drizzle-orm";
import { createTenantUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { invitation, tenant } from "@/lib/db/schema";
import { hashInvitationToken } from "@/lib/invitations/token";

export type AcceptInvitationResult =
  | { ok: true; userId: string; email: string; tenantId: string }
  | { ok: false; status: 400 | 409 | 410; error: string };

/**
 * Core invitation-acceptance logic, decoupled from HTTP so it can be tested
 * directly. The route handler wraps this and adds session/cookie handling.
 *
 * Steps:
 * 1. Atomically CLAIM the invitation with a compare-and-set update (token hash
 *    matches AND not accepted AND not expired). This is the single-use +
 *    expiry guard; concurrent/duplicate accepts lose the race and are rejected.
 * 2. Verify the tenant exists and isn't already linked to an account.
 * 3. Create the tenant user (the ONLY path to a "tenant" role) and link
 *    `tenant.userId`.
 *
 * On any failure after the claim, the claim is rolled back (acceptedAt reset to
 * null) so a transient error doesn't permanently burn the invitation.
 */
export async function acceptInvitation(input: {
  token: string;
  password: string;
  now?: Date;
}): Promise<AcceptInvitationResult> {
  const now = input.now ?? new Date();
  const tokenHash = hashInvitationToken(input.token);

  // 1. Atomic claim.
  const [claimed] = await db
    .update(invitation)
    .set({ acceptedAt: now })
    .where(
      and(
        eq(invitation.token, tokenHash),
        isNull(invitation.acceptedAt),
        gt(invitation.expiresAt, now),
      ),
    )
    .returning();

  if (!claimed) {
    const [existing] = await db
      .select()
      .from(invitation)
      .where(eq(invitation.token, tokenHash))
      .limit(1);

    if (!existing) {
      return { ok: false, status: 400, error: "Undangan tidak ditemukan." };
    }
    if (existing.acceptedAt) {
      return {
        ok: false,
        status: 410,
        error: "Undangan ini sudah pernah digunakan.",
      };
    }
    return {
      ok: false,
      status: 410,
      error: "Undangan ini sudah kedaluwarsa.",
    };
  }

  const rollbackClaim = () =>
    db
      .update(invitation)
      .set({ acceptedAt: null })
      .where(eq(invitation.id, claimed.id));

  // 2. Tenant must exist and be unlinked.
  const [tenantRow] = await db
    .select()
    .from(tenant)
    .where(eq(tenant.id, claimed.tenantId))
    .limit(1);

  if (!tenantRow) {
    await rollbackClaim();
    return { ok: false, status: 400, error: "Data penyewa tidak ditemukan." };
  }
  if (tenantRow.userId) {
    await rollbackClaim();
    return {
      ok: false,
      status: 409,
      error: "Penyewa ini sudah memiliki akun.",
    };
  }

  const email = claimed.email.toLowerCase();

  // 3. Create the tenant user and link it.
  let userId: string;
  try {
    userId = await createTenantUser({
      email,
      password: input.password,
      name: tenantRow.fullName,
    });
  } catch (err) {
    await rollbackClaim();
    console.error("acceptInvitation: createTenantUser failed", err);
    return {
      ok: false,
      status: 400,
      error:
        "Gagal membuat akun. Email ini mungkin sudah terdaftar. Hubungi pemilik kos.",
    };
  }

  await db.update(tenant).set({ userId }).where(eq(tenant.id, tenantRow.id));

  return { ok: true, userId, email, tenantId: tenantRow.id };
}
