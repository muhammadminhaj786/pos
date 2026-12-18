import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import type { MenuItem } from '@pos/shared/schemas';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';
import { ItemPicture } from './item-picture';

/*
 * Menu item card. Decisions come from research (research/README.md and the order-screen notes):
 *  1. Picture in its own frame, name and price BELOW it on a plain background. Never text on a photo.
 *  2. Emoji drawing by default. Simple drawings are recognised faster than photos by low-literacy users.
 *  3. Category colour stripe on top, same colour as the category button, so staff learn groups by colour.
 *  4. Fixed layout: price always bottom-start, same size every card. Sold-out items stay in place
 *     (greyed with a "Finished" label) so nothing shifts and muscle memory keeps working.
 *  5. One tap adds one. Items with options show a "Choose" chip, so staff know a box will open.
 *  6. Count badge + green tint once the item is in the order: instant proof the tap worked.
 *  7. The whole card is the button: about 200 × 224 px, many times the ~1 cm minimum touch size.
 */
export function ItemCard({ item, color, count, onTap }: { item: MenuItem; color: string; count: number; onTap: () => void }) {
  const locale = useLocale();
  const t = useTranslations('order');
  const { main, other } = names(item.name, locale);
  // stock: null = not counted; 0 = all sold (features.inventory).
  const soldOut = !item.isAvailable || item.stock === 0;
  const fewLeft = !soldOut && item.stock !== null && item.stock <= 5 ? item.stock : null;
  const hasOptions = item.optionGroups.length > 0;
  const inOrder = count > 0;

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={soldOut}
      aria-label={[main, soldOut ? t('soldOut') : formatMoney(item.price), inOrder ? t('inOrder', { count }) : ''].filter(Boolean).join(', ')}
      style={{ '--cat': color } as CSSProperties}
      className={cn(
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border-2 text-start shadow-[0_3px_0_var(--color-line)]',
        'transition-[transform,box-shadow] duration-100 outline-none focus-visible:ring-4 focus-visible:ring-info',
        'active:translate-y-0.5 active:shadow-none',
        inOrder ? 'border-go bg-ok-tint' : 'border-line bg-card',
        soldOut && 'opacity-55 grayscale active:translate-y-0',
      )}
    >
      <span aria-hidden className="h-2 w-full shrink-0 bg-(--cat)" />

      <span className="flex min-h-0 flex-1 flex-col gap-1 p-2.5">
        <span className="relative">
          <ItemPicture item={item} label={main} color={color} className="h-[76px] w-full" />
          {hasOptions && !soldOut && (
            // Sits on the plain picture frame (not on a photo's busy area) at the start corner.
            <span className="absolute start-1.5 top-1.5 flex items-center gap-1 rounded-lg bg-info-tint px-1.5 py-0.5 text-sm font-bold text-info shadow-sm">
              <Icon name="sliders" size={14} stroke={2.5} />
              {t('choose')}
            </span>
          )}
        </span>

        <span className={cn('line-clamp-2 text-lg font-extrabold', leadingFor(main))}>{main}</span>
        {item.dealItems.length > 0 ? (
          <span className="line-clamp-2 text-sm font-bold text-ink-soft">{item.dealItems.map((d) => `${d.quantity}× ${names(d.name, locale).main}`).join(' + ')}</span>
        ) : (
          other && <span className={cn('truncate text-sm text-ink-soft', leadingFor(other))}>{other}</span>
        )}

        <span className="mt-auto">
          {soldOut ? (
            <span className="rounded-lg bg-danger-tint px-2 py-0.5 text-base font-extrabold text-danger">{t('soldOut')}</span>
          ) : (
            <span className="flex flex-wrap items-center gap-x-2">
              <span className="num text-xl font-black whitespace-nowrap">{formatMoney(item.price)}</span>
              {fewLeft !== null && <span className="rounded-md bg-warn-tint px-1.5 text-sm font-bold text-ink">{t('fewLeft', { count: fewLeft })}</span>}
            </span>
          )}
        </span>
      </span>

      {inOrder && (
        // key={count}: the badge pops every time the number changes.
        <span
          key={count}
          aria-hidden
          className="num absolute end-1.5 top-3.5 grid size-10 place-items-center rounded-full border-2 border-card bg-go text-lg font-black text-white animate-in duration-200 zoom-in-50"
        >
          {count}
        </span>
      )}
    </button>
  );
}
