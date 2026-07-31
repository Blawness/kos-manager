import type { InvoiceStatus } from "@/lib/invoices/status";
import { INVOICE_STATUS_META } from "@/lib/invoices/status";
import { cn } from "@/lib/utils";

/**
 * Shared invoice-status indicator. Mirrors {@link RoomStatusBadge}'s hairline
 * dot + label styling and maps each invoice status → a CSS-variable color token
 * (never a hardcoded color) via {@link INVOICE_STATUS_META}.
 */
export function InvoiceStatusBadge({
  status,
  className,
}: {
  status: InvoiceStatus;
  className?: string;
}) {
  const meta = INVOICE_STATUS_META[status];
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
