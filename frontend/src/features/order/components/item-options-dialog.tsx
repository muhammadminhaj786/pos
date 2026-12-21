import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { defaultChoiceIds, priceItem } from '@pos/shared';
import { formatMoney } from '@pos/shared/config';
import type { MenuItem, OptionGroup } from '@pos/shared/schemas';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { names } from '../lib/names';
import { ItemPicture } from './item-picture';

/**
 * Size / extras box (design/04-item-options.png). Mount with key={item.id} so it starts fresh per item.
 * Starts with the usual choice already picked (Full), so the common case is just "Add".
 */
export function ItemOptionsDialog({
  item,
  color,
  onClose,
  onAdd,
}: {
  item: MenuItem;
  color: string;
  onClose: () => void;
  onAdd: (choiceIds: string[], quantity: number) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('order');
  const [picked, setPicked] = useState<string[]>(() => defaultChoiceIds(item));
  const [qty, setQty] = useState(1);

  const priced = priceItem(item, picked);
  const total = priced.ok ? priced.unitPrice * qty : 0;
  const n = names(item.name, locale);

  const toggle = (group: OptionGroup, choiceId: string) =>
    setPicked((prev) => {
      if (group.kind === 'many') return prev.includes(choiceId) ? prev.filter((id) => id !== choiceId) : [...prev, choiceId];
      const groupIds = new Set(group.choices.map((c) => c.id));
      return [...prev.filter((id) => !groupIds.has(id)), choiceId];
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="gap-5 rounded-3xl p-6 sm:max-w-3xl">
        <div className="flex items-center gap-4">
          <ItemPicture item={item} label={n.main} color={color} className="size-24 rounded-2xl" emojiClassName="text-6xl" />
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-3xl leading-snug font-extrabold">{n.main}</DialogTitle>
            <DialogDescription className="text-xl text-ink-soft">{n.other ?? formatMoney(item.price)}</DialogDescription>
          </div>
          <DialogClose asChild>
            <Button size="icon" aria-label={t('close')}>
              <Icon name="x" stroke={3} />
            </Button>
          </DialogClose>
        </div>

        {item.optionGroups.map((group) => {
          // Show a price on "pick one" buttons only if the choices cost different amounts.
          const showOnePrice = group.kind === 'one' && group.choices.some((c) => c.priceDelta !== 0);
          return (
            <section key={group.id} className="space-y-3 border-t-2 border-line pt-4">
              <h3 className="text-2xl font-extrabold">{names(group.name, locale).main}</h3>
              <div
                role={group.kind === 'one' ? 'radiogroup' : 'group'}
                aria-label={names(group.name, locale).main}
                className={cn('grid gap-3', group.choices.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}
              >
                {group.choices.map((c) => {
                  const on = picked.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role={group.kind === 'one' ? 'radio' : 'checkbox'}
                      aria-checked={on}
                      onClick={() => toggle(group, c.id)}
                      className={cn(
                        'relative flex min-h-20 flex-col items-center justify-center rounded-2xl border-[1.5px] px-3 py-2 outline-none focus-visible:ring-4 focus-visible:ring-info',
                        on ? 'border-go bg-ok-tint ring-2 ring-go/30' : 'border-edge/60 bg-card shadow-(--shadow-soft)',
                      )}
                    >
                      {on && (
                        <span className="absolute start-2 top-2 grid size-8 place-items-center rounded-full bg-go text-white">
                          <Icon name="check" size={20} stroke={3.5} />
                        </span>
                      )}
                      <span className="flex items-center gap-2 text-2xl font-extrabold">
                        {c.emoji && <span aria-hidden className="font-emoji text-2xl">{c.emoji}</span>}
                        {names(c.name, locale).main}
                      </span>
                      {group.kind === 'many' ? (
                        <span className="num text-lg font-bold text-ink-soft">+ {formatMoney(c.priceDelta)}</span>
                      ) : (
                        showOnePrice && <span className="num text-lg font-bold text-ink-soft">{formatMoney(item.price + c.priceDelta)}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div className="flex items-center gap-3 border-t-2 border-line pt-5">
          <Button size="icon" aria-label={t('oneLess')} disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>
            <Icon name="minus" stroke={3} />
          </Button>
          <span className="num w-14 text-center text-4xl font-extrabold">{qty}</span>
          <Button size="icon" aria-label={t('oneMore')} disabled={qty >= 99} onClick={() => setQty((q) => q + 1)}>
            <Icon name="plus" stroke={3} />
          </Button>
          <Button variant="go" size="lg" icon="plus" className="flex-1" disabled={!priced.ok} onClick={() => onAdd(picked, qty)}>
            {t('add')} · <span className="num">{formatMoney(total)}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
