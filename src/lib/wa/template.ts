/**
 * WhatsApp reminder templates — pure, session-free string logic so it is
 * trivially unit-testable and shared by both the server actions and the
 * `/settings` live preview.
 *
 * v1 NEVER sends WhatsApp; it only renders a message body that is later dropped
 * into a `wa.me` link the owner opens manually.
 */

/**
 * The ONLY placeholders an owner may use in their template. Anything else is a
 * typo and is rejected up front so the tenant never receives a literal `{foo}`.
 */
export const SUPPORTED_PLACEHOLDERS = [
  "nama",
  "kamar",
  "periode",
  "jumlah",
  "jatuh_tempo",
] as const;

export type PlaceholderKey = (typeof SUPPORTED_PLACEHOLDERS)[number];

/** The values substituted into a template — one string per supported placeholder. */
export type TemplateVars = Record<PlaceholderKey, string>;

/**
 * Default Bahasa Indonesia reminder used when the org has not customized its
 * template. Uses every supported placeholder so the preview is representative.
 */
export const DEFAULT_WA_TEMPLATE =
  "Halo {nama}, kami mengingatkan tagihan kamar {kamar} untuk periode " +
  "{periode} sebesar {jumlah} yang jatuh tempo pada {jatuh_tempo}. Mohon " +
  "segera melakukan pembayaran. Terima kasih.";

/** Matches every `{placeholder}` token (lowercase letters + underscore). */
const PLACEHOLDER_PATTERN = /\{([a-z_]+)\}/g;

const SUPPORTED_SET = new Set<string>(SUPPORTED_PLACEHOLDERS);

/**
 * Returns the DISTINCT unknown placeholder names used in `template` (without
 * braces), in first-seen order. An empty array means the template is valid.
 * This is the validation the `updateWaTemplate` action and the settings editor
 * both rely on.
 */
export function validateTemplate(template: string): string[] {
  const unknown: string[] = [];
  const seen = new Set<string>();
  for (const match of template.matchAll(PLACEHOLDER_PATTERN)) {
    const key = match[1];
    if (!SUPPORTED_SET.has(key) && !seen.has(key)) {
      seen.add(key);
      unknown.push(key);
    }
  }
  return unknown;
}

/**
 * Substitutes every supported placeholder in `template` with its value from
 * `vars`. Throws when the template contains an unknown placeholder — callers
 * should `validateTemplate` first (the action does, surfacing a clear message).
 */
export function renderTemplate(template: string, vars: TemplateVars): string {
  const unknown = validateTemplate(template);
  if (unknown.length > 0) {
    throw new Error(
      `Placeholder tidak dikenal: ${unknown.map((u) => `{${u}}`).join(", ")}`,
    );
  }
  return template.replace(
    PLACEHOLDER_PATTERN,
    (_match, key: string) => vars[key as PlaceholderKey],
  );
}
