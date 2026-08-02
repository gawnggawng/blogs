import { Skeleton } from "@/components/ui/skeleton";

export function FeedSkeleton({
  rows = 3,
}: Readonly<{ rows?: number }>) {
  return (
    <div className="flex flex-col gap-8 py-8" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ))}
    </div>
  );
}
