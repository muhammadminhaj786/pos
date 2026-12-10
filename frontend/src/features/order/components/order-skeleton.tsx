import { Skeleton } from '@/components/ui/skeleton';

/** Same shape as the order screen, so nothing jumps when the menu arrives. */
export function OrderSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 gap-3 p-3" aria-busy>
      <div className="flex w-40 flex-col gap-2.5">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="flex-1 rounded-2xl bg-line" />)}
      </div>
      <div className="grid flex-1 auto-rows-[224px] grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
        {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="rounded-2xl bg-line" />)}
      </div>
      <Skeleton className="w-[400px] rounded-2xl bg-line" />
    </div>
  );
}
