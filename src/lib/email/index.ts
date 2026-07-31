/**
 * Email sender abstraction.
 *
 * The email provider is not decided yet (see task 6 brief). Everything that
 * needs to send mail goes through {@link sendInvitationEmail}, which delegates
 * to a single, swappable adapter. To move to a real provider later (e.g.
 * Resend), implement the {@link EmailAdapter} interface and swap the
 * `activeAdapter` assignment below — nothing else in the app changes.
 */

import { consoleEmailAdapter } from "./console-adapter";

export type InvitationEmail = {
  to: string;
  inviteUrl: string;
  tenantName: string;
  orgName: string;
};

export interface EmailAdapter {
  sendInvitationEmail(email: InvitationEmail): Promise<void>;
}

// Single swap point. Replace with a Resend adapter (etc.) when chosen.
const activeAdapter: EmailAdapter = consoleEmailAdapter;

/**
 * Sends the tenant invitation email. In development this logs the invitation
 * URL to the server console (see the console adapter) so the link can be
 * copied without a real mail provider.
 */
export function sendInvitationEmail(email: InvitationEmail): Promise<void> {
  return activeAdapter.sendInvitationEmail(email);
}
