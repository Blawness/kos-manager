import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/loading-skeleton";

export default function InvoiceDetailLoading() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="h-4 w-40 bg-muted" />
      <div className="mt-3">
        <PageHeaderSkeleton />
      </div>
      <div className="mt-6 grid animate-pulse gap-x-6 gap-y-3 border p-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={`d-${i}`}>
            <div className="h-3 w-20 bg-muted" />
            <div className="mt-1.5 h-4 w-28 bg-muted/70" />
          </div>
        ))}
      </div>
      <div className="mt-8">
        <PageHeaderSkeleton />
      </div>
      <TableSkeleton columns={2} rows={3} />
      <div className="mt-8">
        <PageHeaderSkeleton />
      </div>
      <TableSkeleton columns={6} rows={3} />
    </div>
  );
}
