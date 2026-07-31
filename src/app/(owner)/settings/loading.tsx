import { PageHeaderSkeleton } from "@/components/loading-skeleton";

export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeaderSkeleton />
      <div className="mt-6 space-y-4">
        <div className="animate-pulse">
          <div className="h-3 w-24 bg-muted" />
          <div className="mt-2 h-32 border bg-muted/40" />
        </div>
        <div className="animate-pulse">
          <div className="h-3 w-32 bg-muted" />
          <div className="mt-2 h-24 border bg-muted/40" />
        </div>
      </div>
    </div>
  );
}
