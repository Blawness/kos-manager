/**
 * Money helpers — all amounts are integer rupiah (no floats, no cents).
 */

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/**
 * Formats an integer rupiah amount for display: `formatRupiah(1500000)` → `"Rp1.500.000"`.
 * No space after "Rp", no decimals.
 *
 * @throws {RangeError} if `amount` is not a non-negative safe integer.
 */
export function formatRupiah(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(
      `formatRupiah expects a non-negative integer rupiah amount, got: ${amount}`,
    );
  }
  return `Rp${rupiahFormatter.format(amount)}`;
}

/**
 * Grouped digits with "." as thousand separator (e.g. "1.500.000") or plain digits.
 * An optional "Rp"/"rp" prefix and surrounding whitespace are tolerated.
 */
const RUPIAH_INPUT_PATTERN = /^(?:\d{1,3}(?:\.\d{3})+|\d+)$/;

/**
 * Parses form input like `"1.500.000"` into integer rupiah (`1500000`).
 * Returns `null` for anything that is not a non-negative integer amount
 * (negatives, decimals, malformed grouping, non-numeric, unsafe integers).
 */
export function parseRupiah(input: string): number | null {
  const cleaned = input.trim().replace(/^rp\s*/i, "");
  if (!RUPIAH_INPUT_PATTERN.test(cleaned)) {
    return null;
  }
  const amount = Number(cleaned.replaceAll(".", ""));
  return Number.isSafeInteger(amount) ? amount : null;
}
