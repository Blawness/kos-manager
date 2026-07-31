import type { PaymentStatus } from "@/lib/db/schema";
import { PAYMENT_STATUS_META } from "@/lib/payments/labels";
import { cn } from "@/lib/utils";

/**
 * Shared payment-status indicator. Mirrors {@link InvoiceStatusBadge}'s
 * hairline dot + label styling and maps each payment status → a CSS-variable
 * color token via {@link PAYMENT_STATUS_META}.
 */
export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-xs whitespace-nowrap",
        className,
      )}
      data-status={status}
    >
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0", meta.dotClassName)}
      />
      {meta.label}
    </span>
  );
}
