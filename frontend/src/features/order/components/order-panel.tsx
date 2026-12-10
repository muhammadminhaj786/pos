import { useLocale, useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import type { Locale } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';
import type { CartLine } from '../types';

export type PanelBusy = 'pay' | 'send' | null;

/** "Half · Raita" under the item name. */
export const choiceText = (line: CartLine, locale: Locale) => line.choices.map((c) => names(c.name, locale).main).join(' · ');

/** The bill being built: rows, total, and the two final actions (same place on every order). */
export function OrderPanel({
  title,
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
}: {
  title: string;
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
}) {
  const locale = useLocale();
  const t = useTranslations();
  const empty = lines.length === 0;
  const locked = empty || busy !== null || sent;

  return (
    <aside className="flex w-[400px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 border-line bg-card">
      <header className="flex items-baseline justify-between gap-3 border-b-2 border-line px-5 py-3">
        <h2 className="text-2xl font-black">{title}</h2>
        <span className="text-lg text-ink-soft">{t('order.items', { count })}</span>
      </header>

      {empty ? (
        <div className="grid flex-1 place-content-center gap-2 p-6 text-center">
          <span aria-hidden className="font-emoji text-6xl">🍽️</span>
          <p className="text-2xl font-extrabold">{t('order.emptyTitle')}</p>
          <p className="text-lg text-ink-soft">{t('order.emptyHint')}</p>
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1">
          <ul>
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
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold">{t('common.total')}</span>
          <span className="num text-4xl font-black">{formatMoney(total)}</span>
        </div>
        <div className="grid grid-cols-[1fr_1.7fr] gap-3">
          <Button icon="cash" disabled={locked} onClick={onPay}>
            {t('order.pay')}
          </Button>
          <Button variant="go" icon={sent ? 'check' : 'send'} disabled={locked} onClick={onSend}>
            {busy === 'send' ? t('order.sending') : sent ? t('order.sent') : t('order.sendToKitchen')}
          </Button>
        </div>
      </footer>
    </aside>
  );
}
