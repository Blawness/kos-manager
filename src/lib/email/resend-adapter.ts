import { Resend } from "resend";

import { env } from "@/env";
import type {
  EmailAdapter,
  InvitationEmail as InvitationEmailArgs,
} from "./index";
import { InvitationEmail } from "./templates/invitation";

/**
 * Resend-backed email adapter. Renders the React Email template to HTML, then
 * sends via the Resend SDK. Selected by {@link ./index} when `RESEND_API_KEY`
 * is set; otherwise the console adapter is used for local dev.
 *
 * `EMAIL_FROM` is required in production — Resend rejects sends without a
 * verified sender. In dev the adapter still works with a placeholder; the
 * warning is logged but no throw so a developer can iterate on copy without
 * setting up a domain.
 */
export function createResendAdapter(): EmailAdapter {
  if (!env.RESEND_API_KEY) {
    throw new Error(
      "Resend adapter instantiated without RESEND_API_KEY; this is a bug in the adapter selection logic.",
    );
  }
  const client = new Resend(env.RESEND_API_KEY);
  const from = env.EMAIL_FROM ?? "onboarding@resend.dev";

  return {
    async sendInvitationEmail(email: InvitationEmailArgs): Promise<void> {
      const { to, inviteUrl, tenantName, orgName } = email;
      const html = await renderInvitation({
        tenantName,
        orgName,
        inviteUrl,
        expiresInDays: 7,
      });
      const subject = `${tenantName}, Anda diundang ke portal ${orgName}`;
      const result = await client.emails.send({
        from,
        to,
        subject,
        html,
      });
      if ("error" in result && result.error) {
        throw new Error(
          `Resend gagal mengirim email: ${result.error.message ?? "unknown error"}`,
        );
      }
    },
  };
}

/** Server-side render of the invitation template to HTML. */
async function renderInvitation(props: {
  tenantName: string;
  orgName: string;
  inviteUrl: string;
  expiresInDays: number;
}): Promise<string> {
  // Dynamic import keeps `@react-email/components` out of the client bundle
  // and avoids loading `react-dom/server` when the console adapter is active.
  const { render } = await import("@react-email/render");
  return render(InvitationEmail(props));
}
