import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Category } from '@pos/shared/schemas';
import { cn } from '@/lib/utils';
import { leadingFor, names } from '../lib/names';

/** Food groups down the side. Colour stripe = the same colour as that group's item cards. */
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
    <nav aria-label={t('categories')} className="flex w-40 shrink-0 flex-col gap-2.5 overflow-y-auto">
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
              'relative flex min-h-24 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-s-[10px] border-s-(--cat) px-2 text-center outline-none focus-visible:ring-4 focus-visible:ring-info',
              // Active: tinted with the group colour + dark frame. Text stays dark, so any brand colour stays readable.
              active ? 'border-ink border-s-(--cat) bg-[color-mix(in_oklab,var(--cat)_24%,white)] shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'border-line bg-card',
            )}
          >
            <span aria-hidden className="font-emoji text-3xl leading-none">{c.icon}</span>
            <span className={cn('text-lg font-extrabold', leadingFor(n.main))}>{n.main}</span>
            {n.other && <span className={cn('text-sm text-ink-soft', leadingFor(n.other))}>{n.other}</span>}
            {count > 0 && (
              <span className="num absolute end-1.5 top-1.5 grid min-w-7 place-items-center rounded-full bg-go px-1.5 text-sm font-black text-white">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
