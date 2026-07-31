import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Invitation token utilities.
 *
 * Security model:
 * - The PLAINTEXT token is a 32-byte cryptographically random value, base64url
 *   encoded. It is only ever placed in the invitation URL that is sent to the
 *   tenant. It is NEVER stored.
 * - Only the SHA-256 HASH of the token is persisted (`invitation.token`).
 *   Verification recomputes the hash and compares it in constant time.
 * - Tokens expire (default 7 days) and are single-use (guarded by
 *   `acceptedAt` at the acceptance boundary).
 */

const TOKEN_BYTES = 32;

/** Default invitation lifetime, in days. */
export const INVITATION_TTL_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type GeneratedToken = {
  /** Plaintext token — goes in the URL only, never stored. */
  token: string;
  /** SHA-256 hash of the token — this is what gets stored in the DB. */
  tokenHash: string;
};

/**
 * Generates a fresh invitation token: a random 32-byte plaintext value plus its
 * SHA-256 hash. Store `tokenHash`; deliver `token` in the invitation URL.
 */
export function generateInvitationToken(): GeneratedToken {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: hashInvitationToken(token) };
}

/** SHA-256 hash (hex) of a plaintext token. Deterministic. */
export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * Computes the expiry timestamp for a new invitation, `ttlDays` from `now`.
 */
export function invitationExpiresAt(
  now: Date = new Date(),
  ttlDays: number = INVITATION_TTL_DAYS,
): Date {
  return new Date(now.getTime() + ttlDays * MS_PER_DAY);
}

export type InvitationTokenRecord = {
  tokenHash: string;
  expiresAt: Date;
  acceptedAt?: Date | null;
};

/**
 * Verifies a plaintext token against a stored invitation record. Returns true
 * only when ALL of the following hold:
 * - the token's SHA-256 hash matches the stored hash (constant-time compare),
 * - the invitation has not already been accepted,
 * - the invitation has not expired (`expiresAt` strictly in the future).
 *
 * A tampered/incorrect token fails the hash comparison; an expired or
 * already-used invitation fails the state checks.
 */
export function verifyInvitationToken(
  token: string,
  record: InvitationTokenRecord,
  now: Date = new Date(),
): boolean {
  const actual = Buffer.from(hashInvitationToken(token), "hex");
  const expected = Buffer.from(record.tokenHash, "hex");

  // Length guard keeps timingSafeEqual from throwing on malformed hashes and
  // avoids leaking length via an early comparison.
  if (actual.length !== expected.length) {
    return false;
  }
  if (!timingSafeEqual(actual, expected)) {
    return false;
  }
  if (record.acceptedAt) {
    return false;
  }
  return record.expiresAt.getTime() > now.getTime();
}
