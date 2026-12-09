import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { LanguageSwitcher } from './language-switcher';

/** Same bar on every screen: brand · title · language · help (help never moves). */
export function TopBar({ title }: { title: string }) {
  const t = useTranslations('common');
  return (
    <header className="flex h-16 shrink-0 items-center gap-4 bg-ink px-4 text-white">
      <div className="flex items-center gap-2 text-xl font-extrabold">
        <span className="grid size-10 place-items-center rounded-xl bg-warn text-ink">🍽</span>
        {t('appName')}
      </div>
      <h1 className="flex-1 text-center text-2xl font-bold">{title}</h1>
      {/* Reads the URL (usePathname) → must stream inside Suspense with Cache Components. */}
      <Suspense fallback={<div className="h-13 w-56 rounded-xl bg-white/10" />}>
        <LanguageSwitcher />
      </Suspense>
      <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl bg-warn px-4 font-bold text-ink">
        <Icon name="help" size={22} /> {t('help')}
      </button>
    </header>
  );
}
