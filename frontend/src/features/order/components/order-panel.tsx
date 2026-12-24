import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import type { Locale } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { Notice } from '@/components/ui/notice';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import type { IconName } from '@/components/ui/icon';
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
  onPreBill,
  subtotal,
  discountAmount,
  taxAmount,
  onCancelOrder,
  customer,
  onEditCustomer,
  className,
  onClose,
}: {
  /** Display and position come from the order screen (side panel, or full screen on phones). */
  className?: string;
  /** Phones: back to the menu. */
  onClose?: () => void;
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
  /** Shows the Pre Bill slip for this order (undefined = bill printing is off). */
  onPreBill?: () => void;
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
  // Still open after sending: the order can be paid while the screen goes back to the list.
  const canPay = !empty && busy === null;
  const readyWaiting = saved.filter((l) => l.status === 'ready' && !l.servedAt).length;
  const status: Record<ServerLine['status'], { text: string; tone: ChipTone; icon: IconName }> = {
    new: { text: t('order.notSent'), tone: 'busy', icon: 'clock' },
    sent: { text: t('order.withKitchen'), tone: 'neutral', icon: 'chef' },
    ready: { text: t('order.ready'), tone: 'ready', icon: 'check' },
    void: { text: '', tone: 'neutral', icon: 'x' },
  };

  return (
    <aside aria-label={title} className={cn('min-h-0 shrink-0 flex-col overflow-hidden bg-card lg:shadow-(--shadow-soft) lg:ring-1 lg:ring-line', className)}>
      <header className="flex items-center gap-2 border-b border-line px-3 py-3 lg:px-5">
        {onClose && (
          <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label={t('order.backToMenu')} onClick={onClose}>
            <Icon name="back" className="rtl:rotate-180" />
          </Button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <span className="truncate">{title}</span>
            {order && <span className="num rounded-md bg-line/70 px-1.5 text-sm font-bold text-ink-soft">#{String(order.number).padStart(4, '0')}</span>}
          </h2>
          <p className="text-sm text-ink-soft">{t('order.items', { count })}</p>
        </div>
      </header>

      {customer !== undefined && (
        <button
          type="button"
          onClick={onEditCustomer}
          className="mx-3 mt-3 flex items-center gap-3 rounded-xl bg-paper px-3 py-2.5 text-start ring-1 ring-line hover:ring-edge/60"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card ring-1 ring-line">
            <Icon name="bike" size={22} />
          </span>
          {customer ? (
            <span className="min-w-0 flex-1">
              <b className="block truncate text-base">
                {customer.name} · <span className="num" dir="ltr">{customer.phone}</span>
              </b>
              {customer.address && <span className="block truncate text-sm text-ink-soft">{customer.address}</span>}
            </span>
          ) : (
            <span className="flex-1 text-base font-bold text-ink-soft">{t('customer.add')}</span>
          )}
          <span className="text-sm font-bold text-go">{t('customer.edit')}</span>
        </button>
      )}

      {order && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
          {order.type === 'dine_in' &&
            (order.billRequestedAt ? (
              <StatusChip tone="bill" icon="bell">
                {t('order.billAsked')}
              </StatusChip>
            ) : (
              <Button size="xs" variant="quiet" icon="bell" disabled={busy !== null} onClick={onRequestBill}>
                {t('order.askBill')}
              </Button>
            ))}
          {readyWaiting > 0 && (
            <Button size="xs" variant="go" icon="check" disabled={busy !== null} onClick={onPickedUp}>
              {t('order.pickedUp', { count: readyWaiting })}
            </Button>
          )}
          {onOpenItem && (
            <Button size="xs" variant="quiet" icon="plus" disabled={busy !== null} onClick={onOpenItem}>
              {t('openItem.button')}
            </Button>
          )}
          {onDiscount && !order.discount && (
            <Button size="xs" variant="quiet" icon="tag" disabled={busy !== null} onClick={onDiscount}>
              {t('discount.button')}
            </Button>
          )}
          {onPreBill && (
            <Button size="xs" variant="quiet" icon="printer" disabled={busy !== null} onClick={onPreBill}>
              {t('offline.preBill')}
            </Button>
          )}
          {isFeatureEnabled('receiptPrinting') && (
            <Button size="xs" variant="quiet" asChild>
              <Link href={`/receipt/${order.id}`}>
                <Icon name="printer" /> {t('order.printBill')}
              </Link>
            </Button>
          )}
          <Button size="xs" variant="ghost" icon="x" className="ms-auto text-danger hover:bg-danger-tint hover:text-danger" disabled={busy !== null} onClick={onCancelOrder}>
            {t('order.cancelOrder')}
          </Button>
        </div>
      )}

      {empty ? (
        <EmptyState emoji="🍽️" title={t('order.emptyTitle')} hint={t('order.emptyHint')} className="flex-1 content-center" />
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <ul className="divide-y divide-line px-1">
            {saved.map((line) => {
              const n = names(line.name, locale);
              const opts = choiceText(line, locale);
              const st = status[line.status];
              return (
                <li key={line.id} className="flex items-center gap-3 px-2.5 py-3">
                  <span className="num grid h-10 min-w-10 shrink-0 place-items-center rounded-lg bg-paper px-1 text-lg font-extrabold ring-1 ring-line">{line.quantity}×</span>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-base font-bold', leadingFor(n.main))}>{n.main}</p>
                    {opts && <p className={cn('text-sm text-ink-soft', leadingFor(opts))}>{opts}</p>}
                    <StatusChip tone={st.tone} icon={st.icon} size="sm" className="mt-1">
                      {st.text}
                    </StatusChip>
                  </div>
                  <span className="num text-base font-bold whitespace-nowrap">{formatMoney(line.unitPrice * line.quantity)}</span>
                  <Button size="icon-xs" variant="ghost" className="text-danger hover:bg-danger-tint hover:text-danger" aria-label={t('order.remove')} disabled={busy !== null} onClick={() => onAskRemoveSaved(line)}>
                    <Icon name="trash" />
                  </Button>
                </li>
              );
            })}
            {lines.map((line) => {
              const n = names(line.item.name, locale);
              const opts = choiceText(line, locale);
              return (
                <li key={line.key} className={cn('flex items-center gap-3 px-2.5 py-3 transition-colors duration-500', line.key === lastKey && 'bg-ok-tint/70')}>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-base font-bold', leadingFor(n.main))}>{n.main}</p>
                    {opts && <p className={cn('text-sm text-ink-soft', leadingFor(opts))}>{opts}</p>}
                    <p className="num mt-0.5 text-base font-bold">{formatMoney(line.unitPrice * line.quantity)}</p>
                  </div>
                  {/* One pill: − number +. At 1, − asks before removing, so a quick double tap never deletes food. */}
                  <div className="flex shrink-0 items-center rounded-full bg-paper p-1 ring-1 ring-line" dir="ltr">
                    <button
                      type="button"
                      aria-label={t('order.oneLess')}
                      onClick={() => (line.quantity === 1 ? onAskRemove(line) : onStep(line.key, -1))}
                      className="grid size-10 place-items-center rounded-full bg-card text-ink shadow-(--shadow-soft) ring-1 ring-line active:scale-95"
                    >
                      <Icon name="minus" size={18} stroke={3} />
                    </button>
                    <span className="num w-9 text-center text-lg font-extrabold">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={t('order.oneMore')}
                      onClick={() => onStep(line.key, 1)}
                      className="grid size-10 place-items-center rounded-full bg-go text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] active:scale-95"
                    >
                      <Icon name="plus" size={18} stroke={3} />
                    </button>
                  </div>
                  <Button size="icon-xs" variant="ghost" className="text-danger hover:bg-danger-tint hover:text-danger" aria-label={t('order.remove')} onClick={() => onAskRemove(line)}>
                    <Icon name="trash" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      )}

      <footer className="space-y-3 border-t border-line bg-paper/60 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-5">
        {error && <Notice>{error}</Notice>}
        {order?.discount && (
          <div className="grid gap-1 text-base">
            <div className="flex justify-between text-ink-soft">
              <span>{t('discount.before')}</span>
              <span className="num">{formatMoney(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 font-bold">
              <span className="flex flex-wrap items-center gap-x-1.5">
                <Icon name="tag" size={16} className="text-go" />
                {order.discount.kind === 'percent' ? t('discount.linePercent', { value: order.discount.value }) : t('discount.lineAmount')}
                <span className="font-normal text-ink-soft">· {order.discount.reason}</span>
              </span>
              <span className="num">−{formatMoney(discountAmount)}</span>
            </div>
            <Button size="xs" variant="ghost" className="justify-self-start text-ink-soft" disabled={busy !== null} onClick={onRemoveDiscount}>
              {t('discount.remove')}
            </Button>
          </div>
        )}
        {taxAmount > 0 && (
          <div className="grid gap-1 text-base text-ink-soft">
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
          <span className="text-lg font-bold text-ink-soft">{t('common.total')}</span>
          <span className="num text-3xl font-extrabold tracking-tight">{formatMoney(total)}</span>
        </div>
        <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
          <Button icon="cash" disabled={!canPay} onClick={onPay}>
            {t('order.pay')}
          </Button>
          <Button variant="go" icon={sent ? 'check' : 'send'} disabled={!canSend} onClick={onSend} className="[&_svg]:rtl:rotate-180">
            {sent ? t('order.sent') : busy === 'send' ? t('order.sending') : t('order.sendToKitchen')}
          </Button>
        </div>
      </footer>
    </aside>
  );
}
