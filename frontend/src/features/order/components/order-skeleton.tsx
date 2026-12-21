'use client';

import { Skeleton } from '@/components/ui/skeleton';

/** Same shape as the order screen, so nothing jumps when the menu arrives. */
export function OrderSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row lg:gap-4 lg:p-4" aria-busy>
      <div className="flex gap-2 lg:w-36 lg:flex-col xl:w-40">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-13 w-28 shrink-0 rounded-2xl bg-line/70 lg:h-22 lg:w-full" />)}
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-12 rounded-xl bg-line/70" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]">
          {Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl bg-line/70" />)}
        </div>
      </div>
      <Skeleton className="hidden rounded-2xl bg-line/70 lg:block lg:w-[360px] xl:w-[400px]" />
    </div>
  );
}
