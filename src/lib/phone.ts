/**
 * Phone helpers — Indonesian (ID) mobile numbers normalized to E.164.
 *
 * Kept deliberately ID-only and dependency-free (a small regex is simpler and
 * correct for this MVP than pulling in `libphonenumber-js`). Returns `null` for
 * anything that is not a valid ID mobile number — consistent with the
 * null-return convention of `parseRupiah` in `src/lib/money.ts`.
 */

/**
 * Indonesian mobile subscriber number, i.e. the digits AFTER the `+62` country
 * code. It always starts with `8` and (per ITU E.164 / Indonesian numbering)
 * runs 9–12 digits total (e.g. `81234567890`).
 */
const ID_SUBSCRIBER_PATTERN = /^8\d{8,11}$/;

/**
 * Normalizes a raw phone input to E.164 for `wa.me` links.
 *
 * Accepts common Indonesian formats and tolerates spaces, dashes, dots and
 * parentheses:
 *   - `"0812xxxx"`  → `"+62812xxxx"`
 *   - `"62812xxxx"` → `"+62812xxxx"`
 *   - `"+62812xxxx"`→ `"+62812xxxx"` (unchanged)
 *   - `"812xxxx"`   → `"+62812xxxx"` (bare subscriber)
 *
 * Returns `null` for anything that is clearly not an ID mobile number.
 *
 * @param input The raw phone string (from a form field).
 * @param defaultCountry Only `"ID"` is supported; any other value yields `null`.
 */
export function normalizePhoneToE164(
  input: string,
  defaultCountry: "ID" = "ID",
): string | null {
  if (defaultCountry !== "ID" || typeof input !== "string") {
    return null;
  }

  // Strip whitespace and the usual visual separators.
  const compact = input.trim().replace(/[\s\-().]/g, "");
  if (compact === "") {
    return null;
  }

  let subscriber: string;
  if (compact.startsWith("+62")) {
    subscriber = compact.slice(3);
  } else if (compact.startsWith("62")) {
    subscriber = compact.slice(2);
  } else if (compact.startsWith("0")) {
    subscriber = compact.slice(1);
  } else if (compact.startsWith("8")) {
    subscriber = compact;
  } else {
    return null;
  }

  if (!ID_SUBSCRIBER_PATTERN.test(subscriber)) {
    return null;
  }

  return `+62${subscriber}`;
}

/**
 * Builds a `wa.me` URL from an E.164 phone number (drops the leading `+`).
 * `waMeLink("+62812xxxx")` → `"https://wa.me/62812xxxx"`.
 */
export function waMeLink(phoneE164: string): string {
  return `https://wa.me/${phoneE164.replace(/^\+/, "")}`;
}
