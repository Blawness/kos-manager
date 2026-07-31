import { describe, expect, it } from "vitest";

import {
  daysBetween,
  formatDateId,
  formatDateIdShort,
  formatMonthYearId,
  parseDateOnly,
} from "./time";

describe("parseDateOnly", () => {
  it("splits a YYYY-MM-DD string into calendar parts", () => {
    expect(parseDateOnly("2025-01-05")).toEqual({
      year: 2025,
      month: 1,
      day: 5,
    });
  });

  it("throws on malformed input", () => {
    expect(() => parseDateOnly("2025/01/05")).toThrow();
    expect(() => parseDateOnly("not-a-date")).toThrow();
  });
});

describe("formatDateId", () => {
  it("renders the long Indonesian month name", () => {
    expect(formatDateId("2025-01-05")).toBe("5 Januari 2025");
    expect(formatDateId("2025-12-31")).toBe("31 Desember 2025");
  });
});

describe("formatDateIdShort", () => {
  it("renders the 3-letter Indonesian abbreviation", () => {
    expect(formatDateIdShort("2025-01-05")).toBe("5 Jan 2025");
    expect(formatDateIdShort("2025-08-17")).toBe("17 Agu 2025");
  });
});

describe("formatMonthYearId", () => {
  it("renders the long month name with year", () => {
    expect(formatMonthYearId(2025, 1)).toBe("Januari 2025");
  });
});

describe("daysBetween", () => {
  it("is positive when `to` is after `from`", () => {
    expect(daysBetween("2025-01-05", "2025-01-17")).toBe(12);
  });

  it("is zero on the same day", () => {
    expect(daysBetween("2025-01-05", "2025-01-05")).toBe(0);
  });

  it("is negative when `to` is before `from`", () => {
    expect(daysBetween("2025-01-17", "2025-01-05")).toBe(-12);
  });
});
