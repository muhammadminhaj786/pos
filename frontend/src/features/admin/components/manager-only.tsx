'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useSessionStaff } from '@/lib/use-session-staff';

/** Shows its children only to a logged-in manager. The API checks the role too; this only avoids a screen of errors. */
export function ManagerOnly({ children }: { children: ReactNode }) {
  const t = useTranslations('admin');
  const staff = useSessionStaff();
  if (!staff) return null;
  if (staff.role !== 'manager') {
    return <p className="p-10 text-center text-2xl font-bold">{t('managersOnly')}</p>;
  }
  return <>{children}</>;
}
