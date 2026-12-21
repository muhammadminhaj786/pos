import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icon';

export type ChipTone = 'neutral' | 'ready' | 'busy' | 'bill' | 'danger' | 'brand' | 'dark';

const tones: Record<ChipTone, string> = {
  neutral: 'bg-line/70 text-ink',
  ready: 'bg-ready text-white',
  busy: 'bg-warn-tint text-ink ring-1 ring-inset ring-warn/50',
  bill: 'bg-info text-white',
  danger: 'bg-danger-tint text-danger ring-1 ring-inset ring-danger/30',
  brand: 'bg-ok-tint text-go-dark ring-1 ring-inset ring-go/25',
  dark: 'bg-ink text-white',
};

/** Pill with an icon and a word. Colour is never the only signal (a word and an icon always come with it). */
export function StatusChip({
  tone = 'neutral',
  icon,
  size = 'md',
  children,
  className,
}: {
  tone?: ChipTone;
  icon?: IconName;
  size?: 'sm' | 'md';
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1 rounded-full font-bold whitespace-nowrap',
        size === 'sm' ? 'min-h-6 px-2 text-[0.8rem]' : 'min-h-8 px-2.5 text-sm',
        tones[tone],
        className,
      )}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 13 : 16} stroke={2.75} />}
      {children}
    </span>
  );
}
