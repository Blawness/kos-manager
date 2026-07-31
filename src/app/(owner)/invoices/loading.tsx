import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/loading-skeleton";

export default function InvoicesLoading() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeaderSkeleton />
      <div className="mt-6 flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={`filter-${i}`}
            className="h-7 w-20 animate-pulse bg-muted/40"
          />
        ))}
      </div>
      <TableSkeleton columns={6} rows={6} />
    </div>
  );
}
