/**
 * Pure period math for automatic monthly rent invoicing. NO request/session/DB
 * coupling — everything is a function of a tenancy's calendar fields plus an
 * `asOf` date string, so it is exhaustively unit-testable (see periods.test.ts).
 *
 * Billing rule (Asia/Jakarta reference — the caller passes date-only strings):
 *   - Billing is per CALENDAR MONTH. For a billing month M:
 *       • `periodStart` = the tenancy's `startDate` when M is the start month,
 *         otherwise the 1st of M ("tanggal 1 bulan tagih atau tanggal mulai
 *         efektif"). This doubles as the idempotency key together with
 *         `tenancyId` (UNIQUE(tenancyId, periodStart)).
 *       • `periodEnd`   = the last day of M.
 *       • `dueDate`     = day `dueDayOfMonth` of M (1–28, so always valid).
 *   - v1 policy: only the CURRENT month (from `asOf`) is ever issued. There is
 *     NO multi-month backfill — a period is issued once, when its month comes
 *     around, and never retroactively for skipped past months.
 */

import {
  type CalendarDate,
  daysInMonth,
  formatDateOnly,
  parseDateOnly,
} from "@/lib/time";

/** The tenancy fields the period math depends on. */
export type TenancyPeriodInput = {
  startDate: string;
  endDate: string | null;
  dueDayOfMonth: number;
};

export type BillingPeriod = {
  /** First day billed — `startDate` in the start month, else the 1st. */
  periodStart: string;
  /** Last calendar day of the billing month. */
  periodEnd: string;
  /** `dueDayOfMonth` of the billing month. */
  dueDate: string;
};

/** True when `a` (year, month) is strictly before `b` at month granularity. */
function isMonthBefore(
  a: CalendarDate,
  bYear: number,
  bMonth: number,
): boolean {
  return a.year < bYear || (a.year === bYear && a.month < bMonth);
}

/** Builds the billing period for a specific calendar month of a tenancy. */
export function periodForMonth(
  tenancy: TenancyPeriodInput,
  year: number,
  month: number,
): BillingPeriod {
  const start = parseDateOnly(tenancy.startDate);
  const isStartMonth = start.year === year && start.month === month;
  return {
    periodStart: isStartMonth
      ? tenancy.startDate
      : formatDateOnly(year, month, 1),
    periodEnd: formatDateOnly(year, month, daysInMonth(year, month)),
    dueDate: formatDateOnly(year, month, tenancy.dueDayOfMonth),
  };
}

/**
 * The period that must be issued for the CURRENT month (the month of `asOf`),
 * or `null` when nothing should be issued because:
 *   - the tenancy has not started yet (billing month precedes the start month), or
 *   - the tenancy has ended and the billing month starts after its `endDate`.
 *
 * Whether an invoice already exists is NOT this function's concern — that is
 * handled downstream by the UNIQUE(tenancyId, periodStart) + onConflictDoNothing
 * idempotency guard in `generate.ts`.
 */
export function computeNextPeriod(
  tenancy: TenancyPeriodInput,
  asOf: string,
): BillingPeriod | null {
  const now = parseDateOnly(asOf);
  const start = parseDateOnly(tenancy.startDate);

  // Not started yet in this billing month (no backfill, no future issuance).
  if (isMonthBefore(now, start.year, start.month)) {
    return null;
  }

  const period = periodForMonth(tenancy, now.year, now.month);

  // Tenancy ended: never issue a period whose month starts after the end date.
  if (tenancy.endDate) {
    const firstDayOfMonth = formatDateOnly(now.year, now.month, 1);
    if (firstDayOfMonth > tenancy.endDate) {
      return null;
    }
  }

  return period;
}

/**
 * Convenience wrapper: the due period(s) for `asOf`. Returns a single-element
 * array for the current month when billable, otherwise an empty array. Kept
 * as a list to leave room for a future multi-month backfill policy without a
 * signature change.
 */
export function listDuePeriods(
  tenancy: TenancyPeriodInput,
  asOf: string,
): BillingPeriod[] {
  const period = computeNextPeriod(tenancy, asOf);
  return period ? [period] : [];
}
