import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ActiveOrder } from '../types';

/** Open takeaway or delivery orders, newest first, with a big "new order" tile first. */
export function OrderList({ type, orders, now }: { type: 'takeaway' | 'delivery'; orders: ActiveOrder[]; now: number }) {
  const t = useTranslations();
  return (
    <div className="grid content-start gap-3 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))] sm:gap-4">
      <Link
        href={`/order/${type}`}
        className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-go/60 bg-ok-tint/60 text-xl font-bold text-ink outline-none transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-info/40"
      >
        <span className="grid size-14 place-items-center rounded-full bg-go text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)]">
          <Icon name="plus" size={30} stroke={3} />
        </span>
        {t(type === 'takeaway' ? 'tables.newTakeaway' : 'tables.newDelivery')}
      </Link>
      {orders.map((o) => {
        const ready = o.lines.length > 0 && o.lines.every((l) => l.status === 'ready' || l.status === 'void');
        const minutes = Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60_000));
        return (
          <Link
            key={o.id}
            href={`/order/${type}?id=${o.id}`}
            className={cn(
              'flex min-h-40 flex-col gap-2 rounded-2xl p-4 shadow-(--shadow-soft) outline-none transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-info/40',
              ready ? 'bg-ready-tint ring-2 ring-ready' : 'bg-card ring-1 ring-line',
            )}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="num text-3xl font-extrabold">#{String(o.number).padStart(4, '0')}</span>
              <span className="flex items-center gap-1 text-sm text-ink-soft">
                <Icon name="clock" size={14} /> {t('common.minutes', { count: minutes })}
              </span>
            </span>
            {o.customer?.name ? <span className="truncate text-base font-bold">{o.customer.name}</span> : <span />}
            <span className="mt-auto flex items-center justify-between gap-2">
              <StatusChip tone={ready ? 'ready' : o.status === 'open' ? 'busy' : 'neutral'} icon={ready ? 'check' : o.status === 'open' ? 'clock' : 'chef'} size="sm">
                {ready ? t('tables.readyToGo') : o.status === 'open' ? t('order.notSent') : t('order.withKitchen')}
              </StatusChip>
              <span className="num text-lg font-bold">{formatMoney(o.total)}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
