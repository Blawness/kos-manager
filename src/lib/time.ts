/**
 * Time & date-only helpers. Asia/Jakarta (UTC+7, no DST) is the app's single
 * reference timezone. All persisted "date" columns are date-only strings
 * (`YYYY-MM-DD`); the helpers below operate on those calendar values WITHOUT
 * constructing timezone-sensitive `Date` instances, so they are pure and safe
 * to unit-test.
 */

/** Today's date (`YYYY-MM-DD`) in Asia/Jakarta — the app's reference timezone. */
export function todayInJakarta(): string {
  return jakartaDateOnly(new Date());
}

/** The calendar date (`YYYY-MM-DD`) of a `Date` instant, in Asia/Jakarta. */
export function jakartaDateOnly(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export type CalendarDate = { year: number; month: number; day: number };

/** Parses a `YYYY-MM-DD` string into its calendar parts (month is 1–12). */
export function parseDateOnly(iso: string): CalendarDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new RangeError(`Invalid date-only string: ${iso}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Formats calendar parts (month 1–12) back into a `YYYY-MM-DD` string. */
export function formatDateOnly(
  year: number,
  month: number,
  day: number,
): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Number of days in a given month (month is 1–12). */
export function daysInMonth(year: number, month: number): number {
  // Date.UTC(year, month, 0) === last day of `month` (month acts 0-indexed as
  // the following month, day 0 rolls back to the last day of `month`).
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Whole calendar days between two date-only strings, computed as `to - from`.
 * Positive when `to` is after `from`, negative when before, zero when equal.
 * Uses UTC epoch math on the calendar parts so it is pure and DST-free — e.g.
 * `daysBetween("2025-01-05", "2025-01-17")` → 12.
 */
export function daysBetween(from: string, to: string): number {
  const a = parseDateOnly(from);
  const b = parseDateOnly(to);
  const aUtc = Date.UTC(a.year, a.month - 1, a.day);
  const bUtc = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((bUtc - aUtc) / 86_400_000);
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** Indonesian month abbreviations (no trailing dot, three letters when unique). */
const MONTH_NAMES_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Indonesian "Bulan Tahun" label, e.g. `formatMonthYearId(2025, 1)` → "Januari 2025". */
export function formatMonthYearId(year: number, month: number): string {
  return `${MONTH_NAMES_ID[month - 1]} ${year}`;
}

/** Indonesian long date, e.g. `formatDateId("2025-01-05")` → "5 Januari 2025". */
export function formatDateId(iso: string): string {
  const { year, month, day } = parseDateOnly(iso);
  return `${day} ${MONTH_NAMES_ID[month - 1]} ${year}`;
}

/** Indonesian short date, e.g. `formatDateIdShort("2025-01-05")` → "5 Jan 2025". */
export function formatDateIdShort(iso: string): string {
  const { year, month, day } = parseDateOnly(iso);
  return `${day} ${MONTH_NAMES_SHORT_ID[month - 1]} ${year}`;
}

/**
 * Human "terakhir ditagih …" label for a WA reminder timestamp, relative to
 * `asOf` (`YYYY-MM-DD`, Asia/Jakarta). Whole calendar days: same day → "hari
 * ini", 1 → "kemarin", otherwise "N hari lalu". Future/invalid deltas clamp to
 * "hari ini".
 */
export function formatRemindedAgo(remindedAt: Date, asOf: string): string {
  const days = daysBetween(jakartaDateOnly(remindedAt), asOf);
  if (days <= 0) {
    return "Terakhir ditagih hari ini";
  }
  if (days === 1) {
    return "Terakhir ditagih kemarin";
  }
  return `Terakhir ditagih ${days} hari lalu`;
}
