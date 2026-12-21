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
 * Menu item card, v2 ("Warm Ledger", design/redesign.md). Bigger and easier to read at arm's length:
 *  1. A big picture first, edge to edge, the same 4:3 size on every card. Dishes without a photo sit on a
 *     drawn "plate" over their food-group colour, so they look designed, not missing.
 *  2. Never words on top of a photo. Only small solid tags sit in the picture corners.
 *  3. Name large and bold (up to 2 lines), the other language under it, then the price as the
 *     biggest number on the card. Always in the same place, so the eye learns where to look.
 *  4. A full-width strip at the bottom says what a tap does: "+ Add", "Choose" (a question opens first)
 *     or "Finished". It never gets cut off, in English or Urdu.
 *  5. Once in the order: a bronze ring, a light gold card and a count bubble that pops on every tap.
 *  6. Sold-out dishes stay where they are (faded, "Finished") so nothing moves and muscle memory keeps working.
 *  7. The whole card is the button.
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
        'group relative flex h-full min-h-0 flex-col overflow-hidden rounded-[1.35rem] text-start outline-none',
        'transition-[transform,box-shadow,background-color] duration-150 focus-visible:ring-4 focus-visible:ring-info/40',
        'active:scale-[0.97] disabled:active:scale-100',
        inOrder
          ? 'bg-ok-tint/70 shadow-(--shadow-lift) ring-[3px] ring-go'
          : 'bg-card shadow-(--shadow-soft) ring-1 ring-line hover:-translate-y-0.5 hover:shadow-(--shadow-lift)',
        soldOut && 'bg-card/70 shadow-none hover:translate-y-0 hover:shadow-none',
      )}
    >
      <span className="relative block">
        <ItemPicture
          item={item}
          label={main}
          color={color}
          plate
          sizes="(min-width: 640px) 280px, 50vw"
          className={cn(
            'aspect-[4/3] w-full rounded-none bg-[color-mix(in_oklab,var(--cat)_16%,var(--color-paper))]',
            'transition-transform duration-300 group-hover:scale-[1.03]',
            soldOut && 'opacity-45 grayscale',
          )}
          emojiClassName="text-[2.6rem] sm:text-[3.4rem] drop-shadow-[0_3px_4px_rgb(56_38_10/0.18)] transition-transform duration-150 group-active:scale-110"
        />
        <span className="absolute start-2.5 top-2.5 flex flex-wrap gap-1">
          {isDeal && (
            <StatusChip tone="dark" icon="tag">
              {t('deal')}
            </StatusChip>
          )}
          {fewLeft !== null && (
            <StatusChip tone="busy" className="bg-warn-tint">
              {t('fewLeft', { count: fewLeft })}
            </StatusChip>
          )}
        </span>
        {inOrder && (
          // key={count}: the bubble pops every time the number changes.
          <span
            key={count}
            aria-hidden
            className="num absolute end-2.5 top-2.5 grid size-11 place-items-center rounded-full bg-go text-xl font-extrabold text-white shadow-(--shadow-lift) ring-[3px] ring-card animate-in duration-200 zoom-in-50"
          >
            {count}
          </span>
        )}
      </span>

      <span className="flex min-h-0 flex-1 flex-col px-3 pt-2.5 sm:px-4 sm:pt-3">
        <span className={cn('line-clamp-2 text-[1.1rem] font-extrabold text-ink sm:text-[1.3rem]', leadingFor(main))}>{main}</span>
        {isDeal ? (
          <span className="mt-0.5 line-clamp-2 text-sm text-ink-soft sm:text-[0.95rem]">
            {item.dealItems.map((d) => `${d.quantity}× ${names(d.name, locale).main}`).join(' + ')}
          </span>
        ) : (
          other && <span className={cn('truncate text-[0.95rem] text-ink-soft sm:text-base', leadingFor(other))}>{other}</span>
        )}
        <span className={cn('num mt-auto pt-2 text-[1.45rem] leading-tight font-extrabold whitespace-nowrap sm:text-[1.7rem]', soldOut ? 'text-ink-soft line-through decoration-2' : 'text-ink')}>
          {formatMoney(item.price)}
        </span>
      </span>

      <span
        aria-hidden
        className={cn(
          'mx-2.5 mt-2.5 mb-2.5 flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-base font-extrabold sm:mx-3 sm:mb-3 sm:min-h-12 sm:text-lg',
          soldOut
            ? 'bg-danger-tint text-danger ring-1 ring-danger/25 ring-inset'
            : hasOptions
              ? 'bg-info-tint text-info ring-1 ring-info/25 ring-inset group-hover:bg-info group-hover:text-white'
              : 'bg-go text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] group-hover:bg-go-dark',
        )}
      >
        {soldOut ? (
          <>
            <Icon name="x" size={18} stroke={3} /> {t('soldOut')}
          </>
        ) : hasOptions ? (
          <>
            <Icon name="sliders" size={18} stroke={2.5} /> {t('choose')}
          </>
        ) : (
          <>
            <Icon name="plus" size={20} stroke={3} /> {t('add')}
          </>
        )}
      </span>
    </button>
  );
}
