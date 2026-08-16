"use client";

/**
 * Route-level error boundary for the owner dashboard. Catches failures in the
 * Server Component's aggregation queries and offers a retry.
 */
export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        Dashboard pemilik
      </h1>
      <div className="mt-6 rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm font-medium">Gagal memuat dashboard</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Terjadi kesalahan saat mengambil data. Silakan coba lagi.
        </p>
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={reset}
            className="border border-foreground px-3 py-1.5 text-sm font-medium hover:bg-muted"
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>
  );
}
