import { describe, expect, it } from "vitest";
import { formatRupiah, parseRupiah } from "./money";

describe("formatRupiah", () => {
  it("formats a typical amount with dot separators and no space after Rp", () => {
    expect(formatRupiah(1500000)).toBe("Rp1.500.000");
  });

  it("formats zero", () => {
    expect(formatRupiah(0)).toBe("Rp0");
  });

  it("formats amounts below one thousand without separators", () => {
    expect(formatRupiah(999)).toBe("Rp999");
  });

  it("formats large amounts", () => {
    expect(formatRupiah(1234567890123)).toBe("Rp1.234.567.890.123");
  });

  it("never emits decimals", () => {
    expect(formatRupiah(1000)).toBe("Rp1.000");
  });

  it("throws on non-integer amounts", () => {
    expect(() => formatRupiah(1500.5)).toThrow(RangeError);
  });

  it("throws on negative amounts", () => {
    expect(() => formatRupiah(-1)).toThrow(RangeError);
  });

  it("throws on non-finite amounts", () => {
    expect(() => formatRupiah(Number.NaN)).toThrow(RangeError);
    expect(() => formatRupiah(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it("throws on unsafe integers", () => {
    expect(() => formatRupiah(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });
});

describe("parseRupiah", () => {
  it("parses dot-separated form input", () => {
    expect(parseRupiah("1.500.000")).toBe(1500000);
  });

  it("parses plain digits", () => {
    expect(parseRupiah("1500000")).toBe(1500000);
  });

  it("parses zero", () => {
    expect(parseRupiah("0")).toBe(0);
  });

  it("parses large amounts", () => {
    expect(parseRupiah("1.234.567.890.123")).toBe(1234567890123);
  });

  it("accepts an optional Rp prefix and surrounding whitespace", () => {
    expect(parseRupiah("Rp1.500.000")).toBe(1500000);
    expect(parseRupiah("  Rp 1.500.000  ")).toBe(1500000);
    expect(parseRupiah("rp1.500.000")).toBe(1500000);
  });

  it("returns null for empty or whitespace-only input", () => {
    expect(parseRupiah("")).toBeNull();
    expect(parseRupiah("   ")).toBeNull();
  });

  it("returns null for negative values", () => {
    expect(parseRupiah("-1.500.000")).toBeNull();
    expect(parseRupiah("-500")).toBeNull();
  });

  it("returns null for decimal (non-integer) values", () => {
    expect(parseRupiah("1.500.000,50")).toBeNull();
    expect(parseRupiah("1500,5")).toBeNull();
  });

  it("returns null for malformed grouping", () => {
    expect(parseRupiah("1.50")).toBeNull();
    expect(parseRupiah("1..500")).toBeNull();
    expect(parseRupiah(".500")).toBeNull();
    expect(parseRupiah("1500.")).toBeNull();
  });

  it("returns null for non-numeric input", () => {
    expect(parseRupiah("abc")).toBeNull();
    expect(parseRupiah("Rp")).toBeNull();
    expect(parseRupiah("1a000")).toBeNull();
  });

  it("returns null for values beyond the safe integer range", () => {
    expect(parseRupiah("9007199254740993")).toBeNull();
  });

  it("round-trips with formatRupiah", () => {
    expect(parseRupiah(formatRupiah(2750000))).toBe(2750000);
  });
});
