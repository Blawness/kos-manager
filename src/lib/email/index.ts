/**
 * Email sender abstraction.
 *
 * Everything that needs to send mail goes through {@link sendInvitationEmail},
 * which delegates to a single, swappable adapter. The active adapter is
 * selected at module load: if `RESEND_API_KEY` is set we use the Resend
 * adapter (with a React Email template), otherwise we fall back to the
 * console adapter for local development.
 */

import { env } from "@/env";

import { consoleEmailAdapter } from "./console-adapter";
import { createResendAdapter } from "./resend-adapter";

export type InvitationEmail = {
  to: string;
  inviteUrl: string;
  tenantName: string;
  orgName: string;
};

export interface EmailAdapter {
  sendInvitationEmail(email: InvitationEmail): Promise<void>;
}

// Single swap point. Picked once at module load — `env.RESEND_API_KEY` is
// stable for the lifetime of a server process. If the key is added or removed
// the server must be restarted; this is intentional, hot-swapping adapters
// mid-process would break in-flight sends.
let activeAdapter: EmailAdapter = env.RESEND_API_KEY
  ? createResendAdapter()
  : consoleEmailAdapter;

/**
 * Sends the tenant invitation email. In development (no `RESEND_API_KEY`)
 * this logs the invitation URL to the server console so the link can be
 * copied without a real mail provider.
 */
export function sendInvitationEmail(email: InvitationEmail): Promise<void> {
  return activeAdapter.sendInvitationEmail(email);
}

/** Test-only — lets the test suite inject a stub adapter. */
export function __setEmailAdapterForTesting(adapter: EmailAdapter): void {
  activeAdapter = adapter;
}
