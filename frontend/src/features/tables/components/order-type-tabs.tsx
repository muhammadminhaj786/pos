import { useTranslations } from 'next-intl';
import { isFeatureEnabled, type FeatureKey } from '@pos/shared/config';
import { Icon, type IconName } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { BoardType } from '../types';

const tabs: { key: 'dineIn' | 'takeaway' | 'delivery'; type: BoardType; icon: IconName; href: string }[] = [
  { key: 'dineIn', type: 'dine_in', icon: 'table', href: '/tables' },
  { key: 'takeaway', type: 'takeaway', icon: 'bag', href: '/tables?type=takeaway' },
  { key: 'delivery', type: 'delivery', icon: 'bike', href: '/tables?type=delivery' },
];

/**
 * Dine-in / Takeaway / Delivery. Large screens: big tiles down the side. Phones and tablets: one segmented bar
 * across the top. Only order types switched on in pos.config.ts → features are shown.
 */
export function OrderTypeTabs({ active = 'dine_in' }: { active?: BoardType }) {
  const t = useTranslations('tables');
  const visible = tabs.filter((tab) => isFeatureEnabled(tab.key satisfies FeatureKey));
  if (visible.length < 2) return null; // nothing to choose

  return (
    <nav className="grid shrink-0 auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-line/60 p-1 lg:w-52 lg:grid-flow-row lg:auto-rows-min lg:gap-2 lg:bg-transparent lg:p-0">
      {visible.map((tab) => {
        const on = tab.type === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            replace
            aria-current={on ? 'page' : undefined}
            className={cn(
              'flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-base font-bold transition-colors sm:text-lg',
              'lg:min-h-20 lg:justify-start lg:gap-3 lg:rounded-2xl lg:px-4 lg:text-xl',
              on ? 'bg-ink text-white shadow-(--shadow-lift)' : 'text-ink hover:bg-card lg:bg-card lg:shadow-(--shadow-soft) lg:ring-1 lg:ring-line',
            )}
          >
            <span className={cn('grid place-items-center rounded-xl lg:size-11', on ? 'lg:bg-white/12' : 'lg:bg-paper')}>
              <Icon name={tab.icon} size={24} />
            </span>
            {t(tab.key)}
          </Link>
        );
      })}
    </nav>
  );
}
