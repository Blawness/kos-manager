"use client";

import { RouteError } from "@/components/route-error";

export default function TenantsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="Gagal memuat daftar penyewa"
      reset={reset}
      details={error.digest ? `Kode: ${error.digest}` : undefined}
    />
  );
}
