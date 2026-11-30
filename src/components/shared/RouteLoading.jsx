import { Skeleton } from "@/components/ui/skeleton";

export function RouteLoading() {
  return (
    <div className="page-shell" role="status" aria-busy="true">
      <div className="page-container space-y-4">
        <span className="sr-only">Loading page</span>
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-60 max-w-full" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}
