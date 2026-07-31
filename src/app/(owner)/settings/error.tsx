"use client";

import { RouteError } from "@/components/route-error";

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="Gagal memuat pengaturan"
      reset={reset}
      details={error.digest ? `Kode: ${error.digest}` : undefined}
    />
  );
}
