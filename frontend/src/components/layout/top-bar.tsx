import { Suspense } from 'react';
import type { SessionRole } from '@/lib/session';
import { BackButton } from './back-button';
import { Brand } from './brand';
import { HelpButton, type HelpTopic } from './help-button';
import { LanguageSwitcher } from './language-switcher';
import { StaffMenu } from './staff-menu';
import { SyncStatus } from './sync-status';

/**
 * Same bar on every screen, same order: back · brand · where you are · online/offline · language · who is logged in · help.
 * `back` = where the Back button goes when the screen was opened directly (otherwise it goes back where staff came from).
 * On phones the restaurant name, language list and staff buttons fold into small buttons so the title stays readable.
 */
export function TopBar({ title, help, back }: { title: string; help: HelpTopic; back?: { href: string; hideFor?: SessionRole[] } }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 bg-topbar px-2.5 text-white sm:gap-3 sm:px-4">
      {back && <BackButton href={back.href} hideFor={back.hideFor} />}
      {/* Phones: the Back button takes the logo's place, so the screen title still fits. */}
      <div className={back ? 'contents max-sm:hidden' : 'contents'}>
        <Brand />
      </div>
      <span aria-hidden className="hidden h-7 w-px bg-white/20 md:block" />
      <h1 className="min-w-0 flex-1 truncate text-lg font-bold sm:text-xl">{title}</h1>
      <SyncStatus />
      {/* Reads the URL (usePathname) → must stream inside Suspense with Cache Components. */}
      <Suspense fallback={<div className="h-11 w-11 rounded-xl bg-white/10 lg:w-56" />}>
        <LanguageSwitcher />
      </Suspense>
      <StaffMenu />
      <HelpButton topic={help} />
    </header>
  );
}
