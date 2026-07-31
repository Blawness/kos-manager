/**
 * UI labels + color tokens for raw payment status and method values. Mirrors
 * the invoice-status pattern (see `src/lib/invoices/status.ts`): sentence-case
 * Indonesian labels and CSS-variable status tokens — never hardcoded colors.
 */

import type { PaymentMethod, PaymentStatus } from "@/lib/db/schema";

type PaymentStatusMeta = {
  label: string;
  dotClassName: string;
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, PaymentStatusMeta> = {
  pending: {
    label: "Menunggu konfirmasi",
    dotClassName: "bg-status-maintenance",
  },
  confirmed: {
    label: "Dikonfirmasi",
    dotClassName: "bg-status-occupied-paid",
  },
  rejected: {
    label: "Ditolak",
    dotClassName: "bg-status-occupied-overdue",
  },
};

export function paymentStatusLabel(status: PaymentStatus): string {
  return PAYMENT_STATUS_META[status].label;
}

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  transfer: "Transfer",
  cash: "Tunai",
  other: "Lainnya",
};

export function paymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_METHOD_LABELS[method];
}
