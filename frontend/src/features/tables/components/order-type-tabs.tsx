import { useTranslations } from 'next-intl';
import { isFeatureEnabled, type FeatureKey } from '@pos/shared/config';
import { Icon, type IconName } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const tabs: { key: 'dineIn' | 'takeaway' | 'delivery'; icon: IconName }[] = [
  { key: 'dineIn', icon: 'table' },
  { key: 'takeaway', icon: 'bag' },
  { key: 'delivery', icon: 'bike' },
];

/** Only order types switched on in pos.config.ts → features are shown. */
export function OrderTypeTabs({ active = 'dineIn' }: { active?: (typeof tabs)[number]['key'] }) {
  const t = useTranslations('tables');
  const visible = tabs.filter((tab) => isFeatureEnabled(tab.key satisfies FeatureKey));
  if (visible.length < 2) return null; // nothing to choose

  return (
    <nav className="flex w-56 flex-col gap-3">
      {visible.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={cn(
            'flex h-24 items-center gap-4 rounded-2xl border-2 px-5 text-2xl font-bold',
            tab.key === active ? 'border-ink bg-ink text-white' : 'border-line bg-card',
          )}
        >
          <Icon name={tab.icon} size={34} /> {t(tab.key)}
        </button>
      ))}
    </nav>
  );
}
