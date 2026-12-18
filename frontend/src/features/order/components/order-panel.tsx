import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import type { Locale } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';
import type { LocalizedText } from '@pos/shared/i18n';
import type { CartLine, CustomerDraft, ServerLine, ServerOrder } from '../types';

export type PanelBusy = 'pay' | 'send' | 'bill' | null;

/** "Half · Raita" under the item name. */
/** "Half · Raita" for options; "2× Biryani + 2× Soft Drink" for a deal. */
export const choiceText = (
  line: { choices: { name: LocalizedText }[]; dealItems?: { name: LocalizedText; quantity: number }[]; item?: { dealItems?: { name: LocalizedText; quantity: number }[] } },
  locale: Locale,
) => {
  const deal = line.dealItems ?? line.item?.dealItems ?? [];
  return [
    line.choices.map((c) => names(c.name, locale).main).join(' · '),
    deal.map((d) => `${d.quantity}× ${names(d.name, locale).main}`).join(' + '),
  ]
    .filter(Boolean)
    .join(' · ');
};

/** The bill being built: rows, total, and the two final actions (same place on every order). */
export function OrderPanel({
  title,
  order,
  lines,
  lastKey,
  count,
  total,
  busy,
  sent,
  error,
  onStep,
  onAskRemove,
  onPay,
  onSend,
  onAskRemoveSaved,
  onRequestBill,
  onPickedUp,
  onOpenItem,
  onDiscount,
  onRemoveDiscount,
  subtotal,
  discountAmount,
  taxAmount,
  onCancelOrder,
  customer,
  onEditCustomer,
}: {
  title: string;
  /** The order already saved on the server (earlier rounds), or null for a new one. */
  order: ServerOrder | null;
  lines: CartLine[];
  lastKey: string | null;
  count: number;
  total: number;
  busy: PanelBusy;
  sent: boolean;
  error: string | null;
  onStep: (key: string, by: 1 | -1) => void;
  onAskRemove: (line: CartLine) => void;
  onPay: () => void;
  onSend: () => void;
  onAskRemoveSaved: (line: ServerLine) => void;
  onRequestBill: () => void;
  onPickedUp: () => void;
  /** Open item (features.openItem); undefined hides the button. */
  onOpenItem?: () => void;
  /** undefined = discounts are turned off. */
  onDiscount?: () => void;
  onRemoveDiscount: () => void;
  subtotal: number;
  discountAmount: number;
  /** Sales tax in rupees (pos.config.ts → tax). 0 hides the line. */
  taxAmount: number;
  onCancelOrder: () => void;
  /** Takeaway / delivery: who the order is for. undefined = not shown (tables). */
  customer?: CustomerDraft | null;
  onEditCustomer?: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations();
  const saved = order?.lines.filter((l) => l.status !== 'void') ?? [];
  const unsentSaved = saved.some((l) => l.status === 'new');
  const empty = lines.length === 0 && saved.length === 0;
  const canSend = (lines.length > 0 || unsentSaved) && busy === null && !sent;
  const canPay = !empty && busy === null && !sent;
  const readyWaiting = saved.filter((l) => l.status === 'ready' && !l.servedAt).length;
  const statusText = { new: t('order.notSent'), sent: t('order.withKitchen'), ready: t('order.ready'), void: '' } as const;

  return (
    <aside className="flex w-[400px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 border-line bg-card">
      <header className="flex items-baseline justify-between gap-3 border-b-2 border-line px-5 py-3">
        <h2 className="text-2xl font-black">
          {title}
          {order && <span className="num ms-2 text-lg font-bold text-ink-soft">#{String(order.number).padStart(4, '0')}</span>}
        </h2>
        <span className="text-lg text-ink-soft">{t('order.items', { count })}</span>
      </header>

      {customer !== undefined && (
        <button
          type="button"
          onClick={onEditCustomer}
          className="flex items-center gap-3 border-b-2 border-line px-4 py-2 text-start"
        >
          <Icon name="bike" size={24} />
          {customer ? (
            <span className="min-w-0 flex-1">
              <b className="block text-lg">
                {customer.name} · <span className="num" dir="ltr">{customer.phone}</span>
              </b>
              {customer.address && <span className="block truncate text-ink-soft">{customer.address}</span>}
            </span>
          ) : (
            <span className="flex-1 text-lg font-bold text-ink-soft">{t('customer.add')}</span>
          )}
          <span className="font-bold text-go">{t('customer.edit')}</span>
        </button>
      )}

      {order && (
        <div className="flex items-center gap-2 border-b-2 border-line px-3 py-2">
          {order.type === 'dine_in' &&
            (order.billRequestedAt ? (
              <span className="flex min-h-10 items-center gap-1 rounded-lg bg-info-tint px-3 font-bold text-info">
                <Icon name="bell" size={20} /> {t('order.billAsked')}
              </span>
            ) : (
              <Button size="xs" icon="bell" disabled={busy !== null} onClick={onRequestBill}>
                {t('order.askBill')}
              </Button>
            ))}
          {readyWaiting > 0 && (
            <Button size="xs" variant="go" icon="check" disabled={busy !== null} onClick={onPickedUp}>
              {t('order.pickedUp', { count: readyWaiting })}
            </Button>
          )}
          {onOpenItem && (
            <Button size="xs" icon="plus" disabled={busy !== null} onClick={onOpenItem}>
              {t('openItem.button')}
            </Button>
          )}
          {onDiscount && !order.discount && (
            <Button size="xs" disabled={busy !== null} onClick={onDiscount}>
              {t('discount.button')}
            </Button>
          )}
          {isFeatureEnabled('receiptPrinting') && (
            <Button size="xs" asChild>
              <Link href={`/receipt/${order.id}`}>{t('order.printBill')}</Link>
            </Button>
          )}
          <Button size="xs" variant="dangerOutline" icon="x" className="ms-auto" disabled={busy !== null} onClick={onCancelOrder}>
            {t('order.cancelOrder')}
          </Button>
        </div>
      )}

      {empty ? (
        <div className="grid flex-1 place-content-center gap-2 p-6 text-center">
          <span aria-hidden className="font-emoji text-6xl">🍽️</span>
          <p className="text-2xl font-extrabold">{t('order.emptyTitle')}</p>
          <p className="text-lg text-ink-soft">{t('order.emptyHint')}</p>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <ul>
            {saved.map((line) => {
              const n = names(line.name, locale);
              const opts = choiceText(line, locale);
              return (
                <li key={line.id} className="flex items-center gap-2 border-b-2 border-dashed border-line bg-paper/60 px-3 py-2.5">
                  <span className="num w-12 text-center text-2xl font-black">{line.quantity}×</span>
                  <div className="min-w-0 flex-1 ps-1">
                    <p className={cn('text-lg font-extrabold', leadingFor(n.main))}>{n.main}</p>
                    {opts && <p className={cn('text-base text-ink-soft', leadingFor(opts))}>{opts}</p>}
                    <p className={cn('w-fit rounded px-1 text-sm font-bold', line.status === 'ready' ? 'text-go' : line.status === 'new' ? 'bg-warn-tint text-ink' : 'text-ink-soft')}>
                      {statusText[line.status]}
                    </p>
                  </div>
                  <span className="num text-lg font-extrabold whitespace-nowrap">{formatMoney(line.unitPrice * line.quantity)}</span>
                  <Button size="icon-sm" variant="dangerOutline" aria-label={t('order.remove')} disabled={busy !== null} onClick={() => onAskRemoveSaved(line)}>
                    <Icon name="trash" />
                  </Button>
                </li>
              );
            })}
            {lines.map((line) => {
              const n = names(line.item.name, locale);
              const opts = choiceText(line, locale);
              return (
                <li
                  key={line.key}
                  className={cn(
                    'flex items-center gap-2 border-b-2 border-dashed border-line px-3 py-2.5 transition-colors',
                    line.key === lastKey && 'bg-ok-tint',
                  )}
                >
                  {/* − at 1 asks before removing, so a quick double tap never deletes food. */}
                  <Button
                    size="icon-sm"
                    aria-label={t('order.oneLess')}
                    onClick={() => (line.quantity === 1 ? onAskRemove(line) : onStep(line.key, -1))}
                  >
                    <Icon name="minus" stroke={3} />
                  </Button>
                  <span className="num w-9 text-center text-2xl font-black">{line.quantity}</span>
                  <Button size="icon-sm" aria-label={t('order.oneMore')} onClick={() => onStep(line.key, 1)}>
                    <Icon name="plus" stroke={3} />
                  </Button>

                  <div className="min-w-0 flex-1 ps-1">
                    <p className={cn('text-lg font-extrabold', leadingFor(n.main))}>{n.main}</p>
                    {opts && <p className={cn('text-base text-ink-soft', leadingFor(opts))}>{opts}</p>}
                  </div>

                  <span className="num text-lg font-extrabold whitespace-nowrap">{formatMoney(line.unitPrice * line.quantity)}</span>
                  <Button size="icon-sm" variant="dangerOutline" aria-label={t('order.remove')} onClick={() => onAskRemove(line)}>
                    <Icon name="trash" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}

      <footer className="space-y-3 border-t-4 border-ink px-5 pt-3 pb-5">
        {error && (
          <p role="alert" className="rounded-xl border-2 border-danger bg-danger-tint p-3 text-lg font-bold text-danger">
            {error}
          </p>
        )}
        {order?.discount && (
          <div className="grid gap-1 text-lg">
            <div className="flex justify-between">
              <span>{t('discount.before')}</span>
              <span className="num">{formatMoney(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 font-bold">
              <span>
                {order.discount.kind === 'percent' ? t('discount.linePercent', { value: order.discount.value }) : t('discount.lineAmount')}
                <span className="ms-1 font-normal text-ink-soft">· {order.discount.reason}</span>
              </span>
              <span className="num">−{formatMoney(discountAmount)}</span>
            </div>
            <Button size="xs" className="justify-self-start" disabled={busy !== null} onClick={onRemoveDiscount}>
              {t('discount.remove')}
            </Button>
          </div>
        )}
        {taxAmount > 0 && (
          <div className="grid gap-1 text-lg">
            {!order?.discount && (
              <div className="flex justify-between">
                <span>{t('discount.before')}</span>
                <span className="num">{formatMoney(subtotal)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{posConfig.tax.label}</span>
              <span className="num">+{formatMoney(taxAmount)}</span>
            </div>
          </div>
        )}
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold">{t('common.total')}</span>
          <span className="num text-4xl font-black">{formatMoney(total)}</span>
        </div>
        <div className="grid grid-cols-[1fr_1.7fr] gap-3">
          <Button icon="cash" disabled={!canPay} onClick={onPay}>
            {t('order.pay')}
          </Button>
          <Button variant="go" icon={sent ? 'check' : 'send'} disabled={!canSend} onClick={onSend}>
            {busy === 'send' ? t('order.sending') : sent ? t('order.sent') : t('order.sendToKitchen')}
          </Button>
        </div>
      </footer>
    </aside>
  );
}
