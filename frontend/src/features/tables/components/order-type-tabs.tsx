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

/** Only order types switched on in pos.config.ts → features are shown. */
export function OrderTypeTabs({ active = 'dine_in' }: { active?: BoardType }) {
  const t = useTranslations('tables');
  const visible = tabs.filter((tab) => isFeatureEnabled(tab.key satisfies FeatureKey));
  if (visible.length < 2) return null; // nothing to choose

  return (
    <nav className="flex w-56 shrink-0 flex-col gap-3">
      {visible.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          replace
          aria-current={tab.type === active ? 'page' : undefined}
          className={cn(
            'flex h-24 items-center gap-4 rounded-2xl border-2 px-5 text-2xl font-bold',
            tab.type === active ? 'border-ink bg-ink text-white' : 'border-line bg-card',
          )}
        >
          <Icon name={tab.icon} size={34} /> {t(tab.key)}
        </Link>
      ))}
    </nav>
  );
}
