import { getTranslations } from 'next-intl/server';
import { isFeatureEnabled } from '@pos/shared/config';
import { TopBar } from '@/components/layout/top-bar';
import { OfflineOrderScreen } from '@/features/offline';
import { initLocale } from '@/i18n/server';

/**
 * Offline orders (features.offlineMode). Built once per language and kept on the tablet by the
 * service worker, so it opens with no internet: the tablet comes here when another screen can't load.
 */
export default async function OfflinePage() {
  await initLocale();
  const t = await getTranslations('offline');
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('screenTitle')} help="offline" back={{ href: '/tables' }} />
      {isFeatureEnabled('offlineMode') ? <OfflineOrderScreen /> : <p className="p-10 text-center text-2xl">{t('turnedOff')}</p>}
    </main>
  );
}
