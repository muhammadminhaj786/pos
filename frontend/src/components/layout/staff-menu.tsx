'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { useRouter } from '@/i18n/navigation';
import { clearSession, getSessionStaff, subscribeSession, type SessionStaff } from '@/lib/session';

let cached: { raw: string | null; staff: SessionStaff | null } = { raw: null, staff: null };
function snapshot(): SessionStaff | null {
  const raw = typeof document === 'undefined' ? null : document.cookie;
  if (raw !== cached.raw) cached = { raw, staff: getSessionStaff() };
  return cached.staff;
}

/** Who is logged in on this tablet, and a button to end the shift. Hidden on the login screen. */
export function StaffMenu() {
  const t = useTranslations();
  const router = useRouter();
  const staff = useSyncExternalStore(subscribeSession, snapshot, () => null);
  if (!staff) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-end leading-tight md:block">
        <b className="block">{staff.name}</b>
        <span className="text-sm text-white/70">{t(`roles.${staff.role}`)}</span>
      </span>
      <button
        type="button"
        onClick={() => {
          clearSession();
          router.replace('/login');
        }}
        className="flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 font-bold"
      >
        <Icon name="back" size={20} /> {t('common.logout')}
      </button>
    </div>
  );
}
