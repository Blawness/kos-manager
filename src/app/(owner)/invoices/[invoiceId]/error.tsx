"use client";

import { RouteError } from "@/components/route-error";

export default function InvoiceDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="Gagal memuat detail tagihan"
      reset={reset}
      details={error.digest ? `Kode: ${error.digest}` : undefined}
    />
  );
}
