import { Suspense } from 'react';
import { Brand } from './brand';
import { HelpButton, type HelpTopic } from './help-button';
import { LanguageSwitcher } from './language-switcher';
import { StaffMenu } from './staff-menu';

/**
 * Same bar on every screen, same order: brand · where you are · language · who is logged in · help.
 * On phones the restaurant name, language list and staff buttons fold into small buttons so the title stays readable.
 */
export function TopBar({ title, help }: { title: string; help: HelpTopic }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-topbar px-2.5 text-white sm:gap-3 sm:px-4">
      <Brand />
      <span aria-hidden className="hidden h-7 w-px bg-white/20 md:block" />
      <h1 className="min-w-0 flex-1 truncate text-lg font-bold sm:text-xl">{title}</h1>
      {/* Reads the URL (usePathname) → must stream inside Suspense with Cache Components. */}
      <Suspense fallback={<div className="h-11 w-11 rounded-xl bg-white/10 lg:w-56" />}>
        <LanguageSwitcher />
      </Suspense>
      <StaffMenu />
      <HelpButton topic={help} />
    </header>
  );
}
