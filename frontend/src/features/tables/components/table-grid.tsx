import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Icon, type IconName } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { DiningTable, TableStatus } from '../types';

// Colour + icon + word — never colour alone (design rule #4).
const look: Record<TableStatus, { box: string; text: string; icon: IconName }> = {
  free: { box: 'bg-card border-line', text: 'text-go', icon: 'check' },
  eating: { box: 'bg-warn-tint border-warn', text: 'text-ink', icon: 'clock' },
  wantsBill: { box: 'bg-info-tint border-info', text: 'text-info', icon: 'bell' },
};

export function TableGrid({ tables }: { tables: DiningTable[] }) {
  const t = useTranslations();
  return (
    <div className="grid flex-1 grid-cols-4 gap-4">
      {tables.map((tb) => (
        <Link
          key={tb.no}
          href={`/order/${tb.no}`}
          className={cn('flex flex-col justify-between rounded-2xl border-[3px] p-4', look[tb.status].box)}
        >
          <span className="flex items-start justify-between">
            <span className="num text-6xl leading-none font-black">{tb.no}</span>
            {tb.readyCount ? (
              <span className="flex items-center gap-1 rounded-lg bg-go px-2 py-1 text-base font-bold text-white">
                <Icon name="check" size={18} stroke={3} /> {t('tables.foodReady', { count: tb.readyCount })}
              </span>
            ) : null}
          </span>
          <span className={cn('flex items-center gap-2 text-xl font-extrabold', look[tb.status].text)}>
            <Icon name={look[tb.status].icon} size={22} stroke={3} /> {t(`tables.${tb.status}`)}
          </span>
          {tb.total ? (
            <span className="text-lg font-bold">
              <span className="num">{formatMoney(tb.total)}</span> · <span className="text-ink-soft">{t('common.minutes', { count: tb.minutes ?? 0 })}</span>
            </span>
          ) : (
            <span className="text-lg text-ink-soft">{t('tables.tapToStart')}</span>
          )}
        </Link>
      ))}
    </div>
  );
}
