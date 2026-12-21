import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Icon, type IconName } from '@/components/ui/icon';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { DiningTable, TableStatus } from '../types';

// Colour + icon + word: never colour alone (design rule #4).
const look: Record<TableStatus, { card: string; number: string; tone: ChipTone; icon: IconName }> = {
  free: { card: 'bg-card ring-1 ring-line', number: 'text-ink', tone: 'neutral', icon: 'check' },
  eating: { card: 'bg-warn-tint ring-2 ring-warn/70', number: 'text-ink', tone: 'busy', icon: 'clock' },
  wantsBill: { card: 'bg-info-tint ring-2 ring-info', number: 'text-info', tone: 'bill', icon: 'bell' },
};

/** A legend with the count of each status, so the colours explain themselves. */
export function TableLegend({ tables }: { tables: DiningTable[] }) {
  const t = useTranslations('tables');
  const count = (s: TableStatus) => tables.filter((tb) => tb.status === s).length;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {(['free', 'eating', 'wantsBill'] as const).map((s) => (
        <StatusChip key={s} tone={look[s].tone} icon={look[s].icon} className={s === 'free' ? 'bg-ready-tint text-ready' : undefined}>
          {t(s)} <span className="num ms-0.5 rounded-full bg-black/8 px-1.5">{count(s)}</span>
        </StatusChip>
      ))}
    </div>
  );
}

export function TableGrid({ tables }: { tables: DiningTable[] }) {
  const t = useTranslations();
  return (
    <div className="grid content-start gap-3 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))] sm:gap-4 sm:[grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]">
      {tables.map((tb) => {
        const l = look[tb.status];
        return (
          <Link
            key={tb.no}
            href={`/order/${tb.no}`}
            aria-label={`${t('order.table', { table: tb.no })}, ${t(`tables.${tb.status}`)}`}
            className={cn(
              'relative flex min-h-36 flex-col gap-2 rounded-2xl p-3.5 shadow-(--shadow-soft) outline-none transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-info/40 sm:min-h-40 sm:p-4',
              l.card,
            )}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="leading-none">
                <span className="block text-xs font-bold tracking-wide text-ink-soft uppercase">{t('tables.tableWord')}</span>
                <span className={cn('num text-5xl font-extrabold', l.number)}>{tb.no}</span>
              </span>
              {tb.readyCount ? (
                <StatusChip tone="ready" icon="check" size="sm" className="animate-pulse">
                  {t('tables.foodReady', { count: tb.readyCount })}
                </StatusChip>
              ) : null}
            </span>
            <span className="mt-auto grid gap-1.5">
              <StatusChip tone={l.tone} icon={l.icon} size="sm" className={tb.status === 'free' ? 'bg-ready-tint text-ready' : undefined}>
                {t(`tables.${tb.status}`)}
              </StatusChip>
              {tb.total ? (
                <span className="flex items-baseline justify-between gap-2 text-base">
                  <span className="num font-bold">{formatMoney(tb.total)}</span>
                  <span className="flex items-center gap-1 text-sm text-ink-soft">
                    <Icon name="clock" size={14} /> {t('common.minutes', { count: tb.minutes ?? 0 })}
                  </span>
                </span>
              ) : (
                <span className="text-sm text-ink-soft">{t('tables.tapToStart')}</span>
              )}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
