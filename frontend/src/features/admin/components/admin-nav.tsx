import { useTranslations } from 'next-intl';
import { isFeatureEnabled } from '@pos/shared/config';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { AdminSection } from '../types';

const sections: AdminSection[] = ['reports', 'menu', 'staff', ...(isFeatureEnabled('creditUdhar') ? (['udhar'] as const) : [])];

/** Manager screens: one tab per section (swipe sideways on phones), and a clear way back to the floor. */
export function AdminNav({ active }: { active: AdminSection }) {
  const t = useTranslations('admin');
  return (
    <nav className="flex shrink-0 items-center gap-2 border-b border-line bg-card px-3 py-2.5 sm:px-5">
      <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-xl bg-line/60 p-1 sm:flex-none">
        {sections.map((s) => (
          <Link
            key={s}
            href={`/admin/${s}`}
            aria-current={s === active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 shrink-0 items-center rounded-lg px-4 text-base font-bold transition-colors sm:px-5',
              s === active ? 'bg-card text-ink shadow-(--shadow-soft)' : 'text-ink-soft hover:text-ink',
            )}
          >
            {t(`nav.${s}`)}
          </Link>
        ))}
      </div>
      <Link href="/tables" className="ms-auto flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 font-bold text-ink hover:bg-line/60">
        <Icon name="back" size={20} className="rtl:rotate-180" />
        <span className="max-sm:sr-only">{t('backToFloor')}</span>
      </Link>
    </nav>
  );
}
