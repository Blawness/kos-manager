import { z } from "zod";

/**
 * Invitation input schemas.
 *
 * `organizationId`/`tenantId` scoping is always re-verified server-side against
 * the session org — never trusted from the client. Owner-facing actions take a
 * `tenantId`; the public acceptance handler takes the plaintext `token`.
 */

const emailSchema = z
  .union([z.literal(""), z.email({ message: "Format email tidak valid." })])
  .optional();

/** Owner invites a tenant. Email is optional — defaults to the tenant's email. */
export const inviteTenantSchema = z.object({
  tenantId: z.uuid({ message: "Penyewa tidak valid." }),
  email: emailSchema,
});

/** Owner revokes / resends an outstanding invitation, addressed by tenant. */
export const invitationByTenantSchema = z.object({
  tenantId: z.uuid({ message: "Penyewa tidak valid." }),
});

/**
 * Public acceptance payload. `token` is the plaintext token from the URL; the
 * new password must meet the same minimum as owner sign-up.
 */
export const acceptInvitationSchema = z.object({
  token: z.string().min(1, { message: "Token undangan tidak valid." }),
  password: z.string().min(8, { message: "Kata sandi minimal 8 karakter." }),
});

export type InviteTenantInput = z.infer<typeof inviteTenantSchema>;
export type InvitationByTenantInput = z.infer<typeof invitationByTenantSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
