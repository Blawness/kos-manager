import { describe, expect, it } from "vitest";
import { todayInJakarta } from "@/lib/time";
import {
  computeNextPeriod,
  listDuePeriods,
  periodForMonth,
  type TenancyPeriodInput,
} from "./periods";

/**
 * Pure unit tests for the invoice period math. No DB, no session — every case
 * is a function of calendar inputs, so the start/end-of-month, dueDay bounds,
 * mid-month-start, and ended-tenancy rules are all pinned here.
 */

function tenancy(overrides: Partial<TenancyPeriodInput>): TenancyPeriodInput {
  return {
    startDate: "2025-01-01",
    endDate: null,
    dueDayOfMonth: 5,
    ...overrides,
  };
}

describe("computeNextPeriod", () => {
  it("issues the current month for a tenancy that started earlier", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2024-06-10", dueDayOfMonth: 5 }),
      "2025-03-15",
    );
    expect(period).toEqual({
      periodStart: "2025-03-01",
      periodEnd: "2025-03-31",
      dueDate: "2025-03-05",
    });
  });

  it("uses the tenancy start date as periodStart in the START month (mid-month start)", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2025-02-14", dueDayOfMonth: 20 }),
      "2025-02-25",
    );
    expect(period).toEqual({
      periodStart: "2025-02-14", // effective start, not the 1st
      periodEnd: "2025-02-28",
      dueDate: "2025-02-20",
    });
  });

  it("keeps periodStart at the 1st for months after the start month", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2025-02-14", dueDayOfMonth: 20 }),
      "2025-03-01",
    );
    expect(period?.periodStart).toBe("2025-03-01");
  });

  it("handles dueDayOfMonth = 1 (start of month)", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2025-01-01", dueDayOfMonth: 1 }),
      "2025-04-30",
    );
    expect(period).toEqual({
      periodStart: "2025-04-01",
      periodEnd: "2025-04-30",
      dueDate: "2025-04-01",
    });
  });

  it("handles dueDayOfMonth = 28 (upper bound) in February", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2024-12-01", dueDayOfMonth: 28 }),
      "2025-02-10",
    );
    expect(period).toEqual({
      periodStart: "2025-02-01",
      periodEnd: "2025-02-28",
      dueDate: "2025-02-28",
    });
  });

  it("computes the correct periodEnd for a 30-day month and a leap February", () => {
    expect(
      computeNextPeriod(tenancy({ startDate: "2024-01-01" }), "2024-04-15")
        ?.periodEnd,
    ).toBe("2024-04-30");
    expect(
      computeNextPeriod(tenancy({ startDate: "2024-01-01" }), "2024-02-15")
        ?.periodEnd,
    ).toBe("2024-02-29"); // 2024 is a leap year
  });

  it("returns null when the tenancy has not started yet (no backfill/future)", () => {
    expect(
      computeNextPeriod(tenancy({ startDate: "2025-05-01" }), "2025-03-10"),
    ).toBeNull();
  });

  it("issues the end month for an ended tenancy (period contains endDate)", () => {
    const period = computeNextPeriod(
      tenancy({ startDate: "2025-01-01", endDate: "2025-03-10" }),
      "2025-03-05",
    );
    expect(period?.periodStart).toBe("2025-03-01");
  });

  it("returns null for a period AFTER an ended tenancy's endDate", () => {
    expect(
      computeNextPeriod(
        tenancy({ startDate: "2025-01-01", endDate: "2025-03-10" }),
        "2025-04-01",
      ),
    ).toBeNull();
  });

  it("is evaluated at month granularity for the current month's boundaries", () => {
    // asOf on the last day of the month still targets that whole month.
    const period = computeNextPeriod(
      tenancy({ startDate: "2025-01-01", dueDayOfMonth: 5 }),
      "2025-01-31",
    );
    expect(period).toEqual({
      periodStart: "2025-01-01",
      periodEnd: "2025-01-31",
      dueDate: "2025-01-05",
    });
  });
});

describe("periodForMonth", () => {
  it("builds an arbitrary month's period independent of asOf", () => {
    expect(
      periodForMonth(
        tenancy({ startDate: "2025-01-01", dueDayOfMonth: 15 }),
        2025,
        11,
      ),
    ).toEqual({
      periodStart: "2025-11-01",
      periodEnd: "2025-11-30",
      dueDate: "2025-11-15",
    });
  });
});

describe("listDuePeriods", () => {
  it("returns a single period when billable, empty otherwise", () => {
    expect(
      listDuePeriods(tenancy({ startDate: "2025-01-01" }), "2025-03-01"),
    ).toHaveLength(1);
    expect(
      listDuePeriods(tenancy({ startDate: "2025-06-01" }), "2025-03-01"),
    ).toHaveLength(0);
  });
});

describe("todayInJakarta", () => {
  it("returns a valid YYYY-MM-DD date string", () => {
    expect(todayInJakarta()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
