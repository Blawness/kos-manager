"use client";

import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { buttonVariants } from "@/components/ui/button";
import { markInvoiceReminded } from "@/lib/actions/wa";
import { cn } from "@/lib/utils";

/**
 * "Tagih via WA" — opens the prefilled `wa.me` draft in a new tab AND marks the
 * invoice as reminded so the list can show "terakhir ditagih …". v1 never sends
 * automatically: the owner still taps send inside WhatsApp.
 *
 * When `waLink` is null (tenant phone is not a valid ID mobile number) the
 * button is disabled with an explanation instead of producing a broken link.
 */
export function WaReminderButton({
  invoiceId,
  waLink,
  remindedLabel,
  size = "sm",
  align = "start",
}: {
  invoiceId: string;
  waLink: string | null;
  remindedLabel: string | null;
  size?: "sm" | "default";
  align?: "start" | "end";
}) {
  const router = useRouter();
  const action = useAction(markInvoiceReminded);

  async function mark() {
    await action.executeAsync({ invoiceId });
    router.refresh();
  }

  const wrapClass = cn(
    "inline-flex flex-col gap-0.5",
    align === "end" ? "items-end" : "items-start",
  );

  if (!waLink) {
    return (
      <span className={wrapClass}>
        <button
          type="button"
          disabled
          title="Nomor telepon penyewa tidak valid untuk WhatsApp"
          className={cn(buttonVariants({ variant: "outline", size }))}
        >
          <MessageCircle /> Tagih via WA
        </button>
        <span className="text-xs text-muted-foreground">Nomor tidak valid</span>
      </span>
    );
  }

  return (
    <span className={wrapClass}>
      <a
        href={waLink}
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          void mark();
        }}
        className={cn(buttonVariants({ variant: "outline", size }))}
      >
        <MessageCircle /> Tagih via WA
      </a>
      {remindedLabel ? (
        <span className="text-xs text-muted-foreground">{remindedLabel}</span>
      ) : null}
    </span>
  );
}
