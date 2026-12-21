import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icon';

type Tone = 'error' | 'warning' | 'success' | 'info';

const look: Record<Tone, { box: string; icon: IconName; iconColor: string }> = {
  error: { box: 'border-danger/35 bg-danger-tint', icon: 'alert', iconColor: 'text-danger' },
  warning: { box: 'border-warn/50 bg-warn-tint', icon: 'alert', iconColor: 'text-ink' },
  success: { box: 'border-ready/35 bg-ready-tint', icon: 'check', iconColor: 'text-ready' },
  info: { box: 'border-info/30 bg-info-tint', icon: 'info', iconColor: 'text-info' },
};

/**
 * One way to show a message on every screen: tinted box, icon, plain words, and what to do next.
 * Errors are announced to screen readers (role="alert"); the rest are polite (role="status").
 */
export function Notice({
  tone = 'error',
  title,
  children,
  action,
  className,
}: {
  tone?: Tone;
  /** Short first line in bold, e.g. "Could not send". */
  title?: ReactNode;
  /** What happened and what to do now. */
  children?: ReactNode;
  /** Optional button, e.g. "Try again". */
  action?: ReactNode;
  className?: string;
}) {
  const l = look[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-2xl border px-4 py-3 text-ink', l.box, className)}
    >
      <Icon name={l.icon} size={22} className={cn('mt-0.5 shrink-0', l.iconColor)} />
      <div className="min-w-0 flex-1 text-base leading-snug">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cn(title && 'text-ink-soft')}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
