import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Friendly empty screen: a picture, one line saying what is (not) here, and one line saying what to do. */
export function EmptyState({
  emoji,
  title,
  hint,
  action,
  className,
}: {
  emoji: string;
  title: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('grid place-items-center gap-2 p-6 text-center', className)}>
      <span aria-hidden className="mb-1 grid size-20 place-items-center rounded-full bg-paper font-emoji text-5xl ring-1 ring-line">
        {emoji}
      </span>
      <p className="text-xl font-bold text-ink">{title}</p>
      {hint && <p className="max-w-xs text-base text-ink-soft">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
