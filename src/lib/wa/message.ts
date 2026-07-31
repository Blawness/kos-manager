/**
 * Builds the final WhatsApp reminder text + `wa.me` link for an invoice. Pure
 * and session-free: the caller supplies the already-scoped invoice data and the
 * org's template/instructions, so this module never touches the DB or session.
 */

import { formatRupiah } from "@/lib/money";
import { normalizePhoneToE164, waMeLink } from "@/lib/phone";
import { formatDateId, formatMonthYearId, parseDateOnly } from "@/lib/time";
import {
  DEFAULT_WA_TEMPLATE,
  renderTemplate,
  type TemplateVars,
} from "./template";

/** The invoice-side fields needed to fill a reminder template. */
export type InvoiceMessageData = {
  tenantFullName: string;
  roomLabel: string;
  /** `YYYY-MM-DD` — the billing period's first day; rendered as "Bulan Tahun". */
  periodStart: string;
  /** `YYYY-MM-DD` — rendered as an id-ID long date. */
  dueDate: string;
  /** Integer rupiah. */
  totalAmount: number;
};

/** The org-side fields: a custom template + optional transfer instructions. */
export type OrgMessageSettings = {
  waTemplate: string | null;
  paymentInstructions: string | null;
};

/**
 * Assembles the final reminder text from invoice data + org settings. Falls
 * back to {@link DEFAULT_WA_TEMPLATE} when the org has no custom template, and
 * appends the org's transfer instructions (when present) after a blank line.
 */
export function buildInvoiceMessage(
  invoice: InvoiceMessageData,
  org: OrgMessageSettings,
): string {
  const { year, month } = parseDateOnly(invoice.periodStart);
  const vars: TemplateVars = {
    nama: invoice.tenantFullName,
    kamar: invoice.roomLabel,
    periode: formatMonthYearId(year, month),
    jumlah: formatRupiah(invoice.totalAmount),
    jatuh_tempo: formatDateId(invoice.dueDate),
  };

  const template = org.waTemplate?.trim()
    ? org.waTemplate
    : DEFAULT_WA_TEMPLATE;
  const body = renderTemplate(template, vars);

  const instructions = org.paymentInstructions?.trim();
  return instructions ? `${body}\n\n${instructions}` : body;
}

/**
 * Builds the `wa.me` deep link for an invoice reminder, or `null` when the
 * tenant's phone is not a valid ID mobile number (so the UI can disable the
 * button instead of producing a broken link). Reuses the shared `phone` util —
 * no duplicated normalization/encoding.
 */
export function buildInvoiceWaLink(
  invoice: InvoiceMessageData & { tenantPhone: string },
  org: OrgMessageSettings,
): string | null {
  const phone = normalizePhoneToE164(invoice.tenantPhone);
  if (!phone) {
    return null;
  }
  const text = buildInvoiceMessage(invoice, org);
  return buildWaLink(phone, text);
}

/**
 * `wa.me` link with a prefilled message: `https://wa.me/<number>?text=<encoded>`.
 * Extends {@link waMeLink} (which drops the leading `+`) with the URL-encoded
 * `text` query — kept here so the phone util stays link-agnostic.
 */
export function buildWaLink(phoneE164: string, text: string): string {
  return `${waMeLink(phoneE164)}?text=${encodeURIComponent(text)}`;
}
