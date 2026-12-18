import { useTranslations } from 'next-intl';
import { isFeatureEnabled } from '@pos/shared/config';
import { Link } from '@/i18n/navigation';
import type { AdminSection } from '../types';

const sections: AdminSection[] = ['reports', 'menu', 'staff', ...(isFeatureEnabled('creditUdhar') ? (['udhar'] as const) : [])];

/** Manager screens: one tab per section, and a way back to the floor. */
export function AdminNav({ active }: { active: AdminSection }) {
  const t = useTranslations('admin');
  return (
    <nav className="flex flex-wrap items-center gap-2 border-b-2 border-edge bg-card px-5 py-3">
      {sections.map((s) => (
        <Link
          key={s}
          href={`/admin/${s}`}
          aria-current={s === active ? 'page' : undefined}
          className={`flex min-h-12 items-center rounded-xl px-5 text-lg font-extrabold ${
            s === active ? 'bg-topbar text-white' : 'border-2 border-edge bg-card text-ink'
          }`}
        >
          {t(`nav.${s}`)}
        </Link>
      ))}
      <Link href="/tables" className="ms-auto flex min-h-12 items-center rounded-xl px-5 text-lg font-bold text-ink underline">
        {t('backToFloor')}
      </Link>
    </nav>
  );
}
