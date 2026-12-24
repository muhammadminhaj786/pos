'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { usePathname, useRouter } from '@/i18n/navigation';
import { canGoBack, recordPath } from '@/lib/nav-history';
import { useSessionStaff } from '@/lib/use-session-staff';
import type { SessionRole } from '@/lib/session';

/** Keeps lib/nav-history up to date. Rendered once in the app layout. */
export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    recordPath(pathname);
  }, [pathname]);
  return null;
}

/**
 * The Back button at the start of the top bar, same place on every screen.
 * Goes back where staff came from; if the screen was opened directly, goes to `href`.
 */
export function BackButton({ href, hideFor }: { href: string; hideFor?: SessionRole[] }) {
  const t = useTranslations('common');
  const router = useRouter();
  const staff = useSessionStaff();
  if (staff && hideFor?.includes(staff.role)) return null;
  return (
    <button
      type="button"
      onClick={() => (canGoBack() ? router.back() : router.push(href))}
      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-2.5 font-bold outline-none hover:bg-white/15 focus-visible:ring-4 focus-visible:ring-white/40 sm:px-3"
    >
      <Icon name="back" size={20} className="rtl:rotate-180" />
      <span className="max-sm:sr-only">{t('back')}</span>
    </button>
  );
}
