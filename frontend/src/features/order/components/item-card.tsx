import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import type { MenuItem } from '@pos/shared/schemas';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';
import { ItemPicture } from './item-picture';

/*
 * Menu item card ("Warm Ledger", design/redesign.md). Built on the research in research/README.md:
 *  1. Picture first, in a 4:3 frame that is the same size on every card. The frame is tinted with the
 *     food group's colour, so staff still learn groups by colour, without a loud stripe.
 *  2. Never words on top of a photo. Only small solid tags sit in the frame corners.
 *  3. Name, then the other language (or what is inside a deal), then the price: always in the same place.
 *  4. The bottom corner says what a tap does: a round + adds one; "Choose" means a question opens first.
 *  5. Once in the order: a bronze ring, a light gold card and a count bubble that pops on every tap.
 *  6. Sold-out dishes stay where they are (grey, "Finished") so nothing moves and muscle memory keeps working.
 *  7. The whole card is the button, far bigger than the 1 cm minimum touch size, on phones too.
 */
export function ItemCard({ item, color, count, onTap }: { item: MenuItem; color: string; count: number; onTap: () => void }) {
  const locale = useLocale();
  const t = useTranslations('order');
  const { main, other } = names(item.name, locale);
  // stock: null = not counted; 0 = all sold (features.inventory).
  const soldOut = !item.isAvailable || item.stock === 0;
  const fewLeft = !soldOut && item.stock !== null && item.stock <= 5 ? item.stock : null;
  const hasOptions = item.optionGroups.length > 0;
  const isDeal = item.dealItems.length > 0;
  const inOrder = count > 0;

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={soldOut}
      aria-label={[main, soldOut ? t('soldOut') : formatMoney(item.price), hasOptions && !soldOut ? t('choose') : '', inOrder ? t('inOrder', { count }) : '']
        .filter(Boolean)
        .join(', ')}
      style={{ '--cat': color } as CSSProperties}
      className={cn(
        'group relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl text-start outline-none',
        'transition-[transform,box-shadow,background-color] duration-150 focus-visible:ring-4 focus-visible:ring-info/40',
        'active:scale-[0.97] disabled:active:scale-100',
        inOrder ? 'bg-ok-tint/60 shadow-(--shadow-soft) ring-2 ring-go' : 'bg-card shadow-(--shadow-soft) ring-1 ring-line hover:shadow-(--shadow-lift)',
        soldOut && 'bg-card/70 shadow-none',
      )}
    >
      <span className="relative m-1.5 mb-0 block">
        <ItemPicture
          item={item}
          label={main}
          color={color}
          className={cn('aspect-[4/3] w-full rounded-xl bg-[color-mix(in_oklab,var(--cat)_16%,var(--color-paper))]', soldOut && 'opacity-50 grayscale')}
          emojiClassName="text-[2.9rem] sm:text-[3.4rem] drop-shadow-[0_3px_4px_rgb(56_38_10/0.18)] transition-transform duration-150 group-active:scale-110"
        />
        <span className="absolute start-1.5 top-1.5 flex flex-wrap gap-1">
          {isDeal && (
            <StatusChip tone="dark" icon="tag" size="sm">
              {t('deal')}
            </StatusChip>
          )}
          {fewLeft !== null && (
            <StatusChip tone="busy" size="sm" className="bg-warn-tint">
              {t('fewLeft', { count: fewLeft })}
            </StatusChip>
          )}
        </span>
        {inOrder && (
          // key={count}: the bubble pops every time the number changes.
          <span
            key={count}
            aria-hidden
            className="num absolute -end-0.5 -top-0.5 grid size-9 place-items-center rounded-full bg-go text-lg font-extrabold text-white shadow-(--shadow-lift) ring-[3px] ring-card animate-in duration-200 zoom-in-50"
          >
            {count}
          </span>
        )}
      </span>

      <span className="flex min-h-0 flex-1 flex-col gap-0.5 px-3 pt-2 pb-2.5">
        <span className={cn('line-clamp-2 text-[1.02rem] font-bold text-ink sm:text-lg', leadingFor(main))}>{main}</span>
        {isDeal ? (
          <span className="line-clamp-2 text-sm text-ink-soft">{item.dealItems.map((d) => `${d.quantity}× ${names(d.name, locale).main}`).join(' + ')}</span>
        ) : (
          other && <span className={cn('truncate text-sm text-ink-soft', leadingFor(other))}>{other}</span>
        )}

        <span className="mt-auto flex items-center justify-between gap-2 pt-1.5">
          {soldOut ? (
            <StatusChip tone="danger" icon="x" size="sm">
              {t('soldOut')}
            </StatusChip>
          ) : (
            <>
              <span className="num text-lg font-extrabold whitespace-nowrap text-ink sm:text-xl">{formatMoney(item.price)}</span>
              {hasOptions ? (
                <span className="flex min-h-8 items-center gap-1 rounded-full bg-info-tint px-2.5 text-sm font-bold text-info ring-1 ring-info/25 ring-inset">
                  <Icon name="sliders" size={14} stroke={2.5} />
                  {t('choose')}
                </span>
              ) : (
                <span aria-hidden className="grid size-9 place-items-center rounded-full bg-go text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)]">
                  <Icon name="plus" size={20} stroke={3} />
                </span>
              )}
            </>
          )}
        </span>
      </span>
    </button>
  );
}
