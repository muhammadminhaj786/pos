import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ActiveOrder } from '../types';

/** Open takeaway or delivery orders, newest first, with a big "new order" tile first. */
export function OrderList({ type, orders, now }: { type: 'takeaway' | 'delivery'; orders: ActiveOrder[]; now: number }) {
  const t = useTranslations();
  return (
    <div className="grid flex-1 auto-rows-[160px] grid-cols-3 content-start gap-4 overflow-y-auto">
      <Link
        href={`/order/${type}`}
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border-[3px] border-dashed border-go bg-ok-tint text-2xl font-extrabold"
      >
        <Icon name="plus" size={40} stroke={3} /> {t(type === 'takeaway' ? 'tables.newTakeaway' : 'tables.newDelivery')}
      </Link>
      {orders.map((o) => {
        const ready = o.lines.length > 0 && o.lines.every((l) => l.status === 'ready' || l.status === 'void');
        const minutes = Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60_000));
        return (
          <Link
            key={o.id}
            href={`/order/${type}?id=${o.id}`}
            className={cn('flex flex-col justify-between rounded-2xl border-[3px] p-4', ready ? 'border-go bg-ok-tint' : 'border-warn bg-warn-tint')}
          >
            <span className="flex items-baseline justify-between">
              <span className="num text-4xl font-black">#{String(o.number).padStart(4, '0')}</span>
              <span className="text-lg text-ink-soft">{t('common.minutes', { count: minutes })}</span>
            </span>
            {o.customer?.name && <span className="truncate text-lg font-bold">{o.customer.name}</span>}
            <span className="flex items-center justify-between text-lg font-bold">
              <span className="flex items-center gap-1">
                <Icon name={ready ? 'check' : 'clock'} size={20} stroke={3} />
                {ready ? t('tables.readyToGo') : o.status === 'open' ? t('order.notSent') : t('order.withKitchen')}
              </span>
              <span className="num">{formatMoney(o.total)}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
