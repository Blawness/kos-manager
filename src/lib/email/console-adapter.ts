import type { EmailAdapter, InvitationEmail } from "./index";

/**
 * Development/stub email adapter.
 *
 * Instead of sending real email it logs the invitation contents — crucially the
 * invitation URL — to the server console so a developer can copy the link. This
 * is the default adapter until a real provider is chosen.
 */
export const consoleEmailAdapter: EmailAdapter = {
  sendInvitationEmail(email: InvitationEmail): Promise<void> {
    const { to, inviteUrl, tenantName, orgName } = email;
    console.info(
      [
        "",
        "──────────────────────────────────────────────",
        "[email:stub] Undangan penyewa (tidak benar-benar dikirim)",
        `  Kepada   : ${to}`,
        `  Penyewa  : ${tenantName}`,
        `  Kos/Usaha: ${orgName}`,
        `  Link     : ${inviteUrl}`,
        "──────────────────────────────────────────────",
        "",
      ].join("\n"),
    );
    return Promise.resolve();
  },
};
