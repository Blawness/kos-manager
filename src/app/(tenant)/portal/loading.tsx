import { PageHeaderSkeleton } from "@/components/loading-skeleton";

export default function PortalLoading() {
  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeaderSkeleton />
        <div className="h-8 w-20 animate-pulse bg-muted" />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={`s-${i}`} className="animate-pulse border p-4">
            <div className="h-3 w-24 bg-muted" />
            <div className="mt-3 space-y-2">
              <div className="h-3 w-3/4 bg-muted/70" />
              <div className="h-3 w-1/2 bg-muted/70" />
              <div className="h-3 w-2/3 bg-muted/70" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8">
        <PageHeaderSkeleton />
        <div className="mt-3 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={`i-${i}`} className="animate-pulse border p-4">
              <div className="flex justify-between">
                <div>
                  <div className="h-4 w-40 bg-muted" />
                  <div className="mt-1 h-3 w-28 bg-muted/70" />
                </div>
                <div>
                  <div className="h-4 w-24 bg-muted" />
                  <div className="mt-1 h-4 w-16 bg-muted/70" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
