/**
 * Tiny shared loading primitives used by route-level `loading.tsx` files. We
 * intentionally avoid skeleton libraries — the design system is "hairline +
 * muted block", and a single animated `bg-muted` block reads as the same
 * "data is loading" affordance without extra dependencies.
 */

function Block({ className }: { className?: string }) {
  return <div className={className ?? "h-4 w-32 bg-muted"} />;
}

export function PageHeaderSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <Block className="h-7 w-56 bg-muted" />
      <div className="mt-2">
        <Block className="h-4 w-72 bg-muted" />
      </div>
    </div>
  );
}

export function TableSkeleton({
  columns = 4,
  rows = 5,
}: {
  columns?: number;
  rows?: number;
}) {
  const colWidths = Array.from(
    { length: columns },
    (_, i) => `${20 + ((i * 13) % 30)}%`,
  );
  return (
    <div
      className="mt-6 animate-pulse border"
      role="presentation"
      aria-hidden="true"
    >
      <div className="flex gap-4 border-b bg-muted/40 px-4 py-3">
        {colWidths.map((w, i) => (
          <Block key={`h-${i}`} className={`h-3 bg-muted`} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={`r-${r}`}
          className="flex gap-4 border-b px-4 py-3 last:border-b-0"
        >
          {colWidths.map((w, c) => (
            <Block
              key={`c-${r}-${c}`}
              className={`h-4 bg-muted/70`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="mt-6 grid gap-px border bg-border sm:grid-cols-3"
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={`card-${i}`} className="animate-pulse bg-background p-4">
          <Block className="h-3 w-24 bg-muted" />
          <div className="mt-3">
            <Block className="h-7 w-28 bg-muted" />
          </div>
          <div className="mt-2">
            <Block className="h-3 w-32 bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
