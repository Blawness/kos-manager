import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/loading-skeleton";

export default function PropertiesLoading() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeaderSkeleton />
      <TableSkeleton columns={4} rows={4} />
    </div>
  );
}
