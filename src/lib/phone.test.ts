import { describe, expect, it } from "vitest";
import { normalizePhoneToE164, waMeLink } from "./phone";

describe("normalizePhoneToE164", () => {
  it("converts a national 0-prefixed number to E.164", () => {
    expect(normalizePhoneToE164("081234567890")).toBe("+6281234567890");
  });

  it("converts a 62-prefixed number to E.164", () => {
    expect(normalizePhoneToE164("6281234567890")).toBe("+6281234567890");
  });

  it("keeps an already E.164 number unchanged", () => {
    expect(normalizePhoneToE164("+6281234567890")).toBe("+6281234567890");
  });

  it("accepts a bare subscriber number starting with 8", () => {
    expect(normalizePhoneToE164("81234567890")).toBe("+6281234567890");
  });

  it("tolerates spaces, dashes, dots and parentheses", () => {
    expect(normalizePhoneToE164("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizePhoneToE164("0812 3456 7890")).toBe("+6281234567890");
    expect(normalizePhoneToE164("(0812) 3456.7890")).toBe("+6281234567890");
    expect(normalizePhoneToE164("  +62 812 3456 7890  ")).toBe(
      "+6281234567890",
    );
  });

  it("accepts the shortest and longest valid mobile lengths", () => {
    // 9-digit subscriber (8 + 8 more)
    expect(normalizePhoneToE164("08123456789")).toBe("+628123456789");
    // 12-digit subscriber (8 + 11 more)
    expect(normalizePhoneToE164("0812345678901")).toBe("+62812345678901");
    // 13-digit subscriber is too long → rejected
    expect(normalizePhoneToE164("081234567890123")).toBeNull();
  });

  it("returns null for clearly invalid input", () => {
    expect(normalizePhoneToE164("")).toBeNull();
    expect(normalizePhoneToE164("   ")).toBeNull();
    expect(normalizePhoneToE164("abcdefg")).toBeNull();
    expect(normalizePhoneToE164("021555123")).toBeNull(); // landline (starts 0 → 21...)
    expect(normalizePhoneToE164("12345")).toBeNull(); // doesn't start with 0/62/8
    expect(normalizePhoneToE164("0812")).toBeNull(); // too short
    expect(normalizePhoneToE164("0812abc4567")).toBeNull(); // letters mixed in
    expect(normalizePhoneToE164("+1 202 555 0100")).toBeNull(); // non-ID country
  });

  it("returns null when defaultCountry is not ID", () => {
    // @ts-expect-error only "ID" is supported by the signature
    expect(normalizePhoneToE164("081234567890", "US")).toBeNull();
  });
});

describe("waMeLink", () => {
  it("drops the leading + to form a wa.me URL", () => {
    expect(waMeLink("+6281234567890")).toBe("https://wa.me/6281234567890");
  });
});
