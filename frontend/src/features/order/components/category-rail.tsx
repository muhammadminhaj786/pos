import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Category } from '@pos/shared/schemas';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';

/**
 * Food groups. Large screens: a column of tiles down the side. Phones and tablets: one row of chips
 * you can swipe sideways, so the food gets the most room. The group colour matches its dish frames.
 */
export function CategoryRail({
  categories,
  activeId,
  counts,
  onSelect,
}: {
  categories: Category[];
  activeId: string | undefined;
  /** How many of each group are already in the order. */
  counts: Map<string, number>;
  onSelect: (id: string) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('order');

  return (
    <nav
      aria-label={t('categories')}
      className="no-scrollbar -mx-3 flex shrink-0 gap-2 overflow-x-auto px-3 pt-1.5 pb-1 lg:mx-0 lg:pt-0 lg:w-36 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:px-0 lg:pb-0 xl:w-40"
    >
      {categories.map((c) => {
        const active = c.id === activeId;
        const n = names(c.name, locale);
        const count = counts.get(c.id) ?? 0;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(c.id)}
            style={{ '--cat': c.color } as CSSProperties}
            className={cn(
              'relative flex shrink-0 items-center gap-2 rounded-2xl px-3.5 text-start outline-none transition-colors focus-visible:ring-4 focus-visible:ring-info/40',
              'min-h-13 lg:min-h-22 lg:flex-col lg:justify-center lg:gap-1 lg:px-2 lg:text-center',
              active ? 'bg-ink text-white shadow-(--shadow-lift)' : 'bg-card text-ink shadow-(--shadow-soft) ring-1 ring-line hover:bg-paper',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-xl font-emoji text-2xl leading-none lg:size-11 lg:text-3xl',
                active ? 'bg-white/12' : 'bg-[color-mix(in_oklab,var(--cat)_18%,var(--color-paper))]',
              )}
            >
              {c.icon}
            </span>
            <span className="flex flex-col leading-tight lg:items-center">
              <span className={cn('text-base font-bold whitespace-nowrap lg:whitespace-normal', leadingFor(n.main))}>{n.main}</span>
              {n.other && <span className={cn('hidden text-sm lg:block', active ? 'text-white/70' : 'text-ink-soft', leadingFor(n.other))}>{n.other}</span>}
            </span>
            {/* Group colour, so it matches the dish frames. */}
            <span aria-hidden className="absolute inset-x-4 bottom-1 hidden h-1 rounded-full bg-(--cat) lg:block" />
            {count > 0 && (
              <span className="num absolute -end-1 -top-1 grid min-w-6 place-items-center rounded-full bg-go px-1.5 text-xs font-extrabold text-white ring-2 ring-paper lg:end-1.5 lg:top-1.5 lg:ring-0">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
