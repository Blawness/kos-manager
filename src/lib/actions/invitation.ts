"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { env } from "@/env";
import { ActionError, ownerActionClient } from "@/lib/actions/safe-action";
import { db } from "@/lib/db";
import { getTenantByIdForOrg } from "@/lib/db/queries";
import { invitation } from "@/lib/db/schema";
import { sendInvitationEmail } from "@/lib/email";
import {
  generateInvitationToken,
  invitationExpiresAt,
} from "@/lib/invitations/token";
import {
  invitationByTenantSchema,
  inviteTenantSchema,
} from "@/lib/validators/invitation";

/** Builds the public acceptance URL for a plaintext token. */
function buildInviteUrl(token: string): string {
  return `${env.NEXT_PUBLIC_APP_URL}/invitation/${token}`;
}

/**
 * Creates a fresh invitation for a tenant: deletes any outstanding (unaccepted)
 * invitation, inserts a new row storing only the token HASH, and sends the
 * email (stub logs the URL). Returns the plaintext invite URL so the owner UI
 * can surface it in dev. Shared by `inviteTenant` and `resendInvitation`.
 */
async function issueInvitation(input: {
  organizationId: string;
  tenantId: string;
  tenantFullName: string;
  email: string;
  organizationName: string;
}): Promise<string> {
  const { token, tokenHash } = generateInvitationToken();
  const expiresAt = invitationExpiresAt();

  await db.transaction(async (tx) => {
    // A tenant has at most one outstanding invitation — drop unaccepted ones.
    await tx
      .delete(invitation)
      .where(
        and(
          eq(invitation.organizationId, input.organizationId),
          eq(invitation.tenantId, input.tenantId),
          isNull(invitation.acceptedAt),
        ),
      );
    await tx.insert(invitation).values({
      organizationId: input.organizationId,
      tenantId: input.tenantId,
      email: input.email,
      token: tokenHash,
      expiresAt,
    });
  });

  const inviteUrl = buildInviteUrl(token);
  await sendInvitationEmail({
    to: input.email,
    inviteUrl,
    tenantName: input.tenantFullName,
    orgName: input.organizationName,
  });

  return inviteUrl;
}

export const inviteTenant = ownerActionClient
  .inputSchema(inviteTenantSchema)
  .action(async ({ parsedInput, ctx }) => {
    const tenant = await getTenantByIdForOrg(
      ctx.organizationId,
      parsedInput.tenantId,
    );
    if (!tenant) {
      throw new ActionError("Penyewa tidak ditemukan.");
    }
    if (tenant.userId) {
      throw new ActionError("Penyewa ini sudah memiliki akun.");
    }

    const email = (
      parsedInput.email?.trim() ||
      tenant.email ||
      ""
    ).toLowerCase();
    if (!email) {
      throw new ActionError(
        "Email penyewa belum ada. Isi email pada data penyewa atau masukkan di sini.",
      );
    }

    const inviteUrl = await issueInvitation({
      organizationId: ctx.organizationId,
      tenantId: tenant.id,
      tenantFullName: tenant.fullName,
      email,
      organizationName: ctx.organizationName,
    });

    revalidatePath("/tenants");
    return { inviteUrl, email };
  });

export const resendInvitation = ownerActionClient
  .inputSchema(invitationByTenantSchema)
  .action(async ({ parsedInput, ctx }) => {
    const tenant = await getTenantByIdForOrg(
      ctx.organizationId,
      parsedInput.tenantId,
    );
    if (!tenant) {
      throw new ActionError("Penyewa tidak ditemukan.");
    }
    if (tenant.userId) {
      throw new ActionError("Penyewa ini sudah memiliki akun.");
    }

    const email = (tenant.email || "").toLowerCase();
    if (!email) {
      throw new ActionError(
        "Email penyewa belum ada. Perbarui data penyewa terlebih dahulu.",
      );
    }

    // Regenerate rather than resend the old token — safer (old link dies).
    const inviteUrl = await issueInvitation({
      organizationId: ctx.organizationId,
      tenantId: tenant.id,
      tenantFullName: tenant.fullName,
      email,
      organizationName: ctx.organizationName,
    });

    revalidatePath("/tenants");
    return { inviteUrl, email };
  });

export const revokeInvitation = ownerActionClient
  .inputSchema(invitationByTenantSchema)
  .action(async ({ parsedInput, ctx }) => {
    const tenant = await getTenantByIdForOrg(
      ctx.organizationId,
      parsedInput.tenantId,
    );
    if (!tenant) {
      throw new ActionError("Penyewa tidak ditemukan.");
    }

    // Revoke = delete the outstanding, unaccepted invitation row(s). Accepted
    // invitations are historical and left untouched.
    const deleted = await db
      .delete(invitation)
      .where(
        and(
          eq(invitation.organizationId, ctx.organizationId),
          eq(invitation.tenantId, tenant.id),
          isNull(invitation.acceptedAt),
        ),
      )
      .returning({ id: invitation.id });

    if (deleted.length === 0) {
      throw new ActionError("Tidak ada undangan aktif untuk dibatalkan.");
    }

    revalidatePath("/tenants");
    return { revoked: deleted.length };
  });
