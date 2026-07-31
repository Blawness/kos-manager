import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/loading-skeleton";

export default function TenantsLoading() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeaderSkeleton />
      <TableSkeleton columns={5} rows={4} />
    </div>
  );
}
