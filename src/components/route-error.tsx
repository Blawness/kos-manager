"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary used by every `error.tsx` under (owner) and
 * (tenant). Centralises the copy + recovery affordance so a thrown query
 * anywhere presents the same retry UX. Server-rendered data failures bubble
 * up here from the nearest `error.tsx` segment.
 */
export function RouteError({
  title,
  reset,
  details,
}: {
  title: string;
  reset: () => void;
  details?: ReactNode;
}) {
  return (
    <div>
      <div className="mt-6 border border-dashed p-10 text-center">
        <p className="text-sm font-medium">{title}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Terjadi kesalahan saat mengambil data. Silakan coba lagi.
        </p>
        {details ? (
          <p className="mx-auto mt-3 max-w-md text-xs text-muted-foreground">
            {details}
          </p>
        ) : null}
        <div className="mt-4 flex justify-center">
          <Button onClick={reset}>Coba lagi</Button>
        </div>
      </div>
    </div>
  );
}
