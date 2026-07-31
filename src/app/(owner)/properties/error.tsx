"use client";

import { RouteError } from "@/components/route-error";

export default function PropertiesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="Gagal memuat daftar properti"
      reset={reset}
      details={error.digest ? `Kode: ${error.digest}` : undefined}
    />
  );
}
