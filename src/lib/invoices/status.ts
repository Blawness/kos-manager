/**
 * Single source of truth for invoice status → color token + Indonesian label.
 *
 * Reuses the same status CSS variables as rooms (see `globals.css`) so the
 * whole app renders consistent indicators. NEVER hardcode a color in JSX.
 */

/** Raw invoice status as stored in the DB (`invoice_status` enum). */
export type InvoiceStatus = "unpaid" | "partial" | "paid" | "overdue";

type InvoiceStatusMeta = {
  /** Sentence-case Indonesian label shown to the user. */
  label: string;
  /** Tailwind class for the solid status dot (uses a CSS variable). */
  dotClassName: string;
};

export const INVOICE_STATUS_META: Record<InvoiceStatus, InvoiceStatusMeta> = {
  unpaid: {
    label: "Belum dibayar",
    dotClassName: "bg-status-vacant",
  },
  partial: {
    label: "Dibayar sebagian",
    dotClassName: "bg-status-maintenance",
  },
  paid: {
    label: "Lunas",
    dotClassName: "bg-status-occupied-paid",
  },
  overdue: {
    label: "Terlambat",
    dotClassName: "bg-status-occupied-overdue",
  },
};

/** Sentence-case Indonesian label for a raw invoice status. */
export function invoiceStatusLabel(status: InvoiceStatus): string {
  return INVOICE_STATUS_META[status].label;
}
