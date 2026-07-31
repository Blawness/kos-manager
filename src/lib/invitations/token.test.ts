import { describe, expect, it } from "vitest";
import {
  generateInvitationToken,
  hashInvitationToken,
  INVITATION_TTL_DAYS,
  invitationExpiresAt,
  verifyInvitationToken,
} from "./token";

describe("generateInvitationToken", () => {
  it("returns a plaintext token and its matching hash", () => {
    const { token, tokenHash } = generateInvitationToken();
    expect(token).toBeTypeOf("string");
    expect(token.length).toBeGreaterThan(0);
    expect(tokenHash).toBe(hashInvitationToken(token));
  });

  it("produces a base64url plaintext token (URL-safe, no padding)", () => {
    const { token } = generateInvitationToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("produces a 64-char hex sha256 hash", () => {
    const { tokenHash } = generateInvitationToken();
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is unique across calls (plaintext and hash differ)", () => {
    const a = generateInvitationToken();
    const b = generateInvitationToken();
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).not.toBe(b.tokenHash);
  });
});

describe("hashInvitationToken", () => {
  it("is deterministic for the same input", () => {
    expect(hashInvitationToken("abc")).toBe(hashInvitationToken("abc"));
  });

  it("differs for different inputs", () => {
    expect(hashInvitationToken("abc")).not.toBe(hashInvitationToken("abd"));
  });

  it("never returns the plaintext", () => {
    expect(hashInvitationToken("secret-token")).not.toBe("secret-token");
  });
});

describe("invitationExpiresAt", () => {
  it("defaults to 7 days from now", () => {
    expect(INVITATION_TTL_DAYS).toBe(7);
    const now = new Date("2025-01-01T00:00:00.000Z");
    expect(invitationExpiresAt(now).toISOString()).toBe(
      "2025-01-08T00:00:00.000Z",
    );
  });

  it("honours a custom ttl", () => {
    const now = new Date("2025-01-01T00:00:00.000Z");
    expect(invitationExpiresAt(now, 1).toISOString()).toBe(
      "2025-01-02T00:00:00.000Z",
    );
  });
});

describe("verifyInvitationToken", () => {
  const now = new Date("2025-01-01T00:00:00.000Z");

  it("accepts a valid, unexpired, unaccepted token", () => {
    const { token, tokenHash } = generateInvitationToken();
    const ok = verifyInvitationToken(
      token,
      { tokenHash, expiresAt: invitationExpiresAt(now) },
      now,
    );
    expect(ok).toBe(true);
  });

  it("rejects a tampered token (hash mismatch)", () => {
    const { token, tokenHash } = generateInvitationToken();
    const tampered = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;
    const ok = verifyInvitationToken(
      tampered,
      { tokenHash, expiresAt: invitationExpiresAt(now) },
      now,
    );
    expect(ok).toBe(false);
  });

  it("rejects a completely different token", () => {
    const { tokenHash } = generateInvitationToken();
    const other = generateInvitationToken();
    const ok = verifyInvitationToken(
      other.token,
      { tokenHash, expiresAt: invitationExpiresAt(now) },
      now,
    );
    expect(ok).toBe(false);
  });

  it("rejects an expired token even if the hash matches", () => {
    const { token, tokenHash } = generateInvitationToken();
    const expiredAt = new Date(now.getTime() - 1000);
    const ok = verifyInvitationToken(
      token,
      { tokenHash, expiresAt: expiredAt },
      now,
    );
    expect(ok).toBe(false);
  });

  it("rejects a token whose invitation was already accepted", () => {
    const { token, tokenHash } = generateInvitationToken();
    const ok = verifyInvitationToken(
      token,
      {
        tokenHash,
        expiresAt: invitationExpiresAt(now),
        acceptedAt: new Date(now.getTime() - 5000),
      },
      now,
    );
    expect(ok).toBe(false);
  });

  it("rejects a malformed stored hash without throwing", () => {
    const { token } = generateInvitationToken();
    const ok = verifyInvitationToken(
      token,
      { tokenHash: "not-a-real-hash", expiresAt: invitationExpiresAt(now) },
      now,
    );
    expect(ok).toBe(false);
  });
});
