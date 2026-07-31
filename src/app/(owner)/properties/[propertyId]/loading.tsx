import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/loading-skeleton";

export default function PropertyDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="h-4 w-44 bg-muted" />
      <div className="mt-3">
        <PageHeaderSkeleton />
      </div>
      <div className="mt-8">
        <PageHeaderSkeleton />
        <TableSkeleton columns={5} rows={5} />
      </div>
    </div>
  );
}
