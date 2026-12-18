'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { connection } from '@/lib/connection';

/** Amber bar while a write is being retried after the connection dropped (features.offlineMode). */
export function ConnectionBanner() {
  const t = useTranslations('connection');
  const state = useSyncExternalStore(connection.subscribe, connection.get, () => 'online' as const);
  if (state === 'online') return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 border-b-2 border-warn bg-warn-tint px-4 py-2 text-center text-lg font-bold text-ink">
      {t('retrying')}
    </div>
  );
}
