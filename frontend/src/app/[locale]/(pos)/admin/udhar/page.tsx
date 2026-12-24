import { getTranslations } from 'next-intl/server';
import { isFeatureEnabled } from '@pos/shared/config';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { AdminNav, ManagerOnly, UdharAdmin } from '@/features/admin';

export default async function AdminUdharPage() {
  await initLocale();
  const t = await getTranslations();
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('admin.title')} help="admin" back={{ href: '/tables' }} />
      <AdminNav active="udhar" />
      {isFeatureEnabled('creditUdhar') ? (
        <ManagerOnly>
          <UdharAdmin />
        </ManagerOnly>
      ) : (
        <p className="p-10 text-center text-2xl">{t('udhar.turnedOff')}</p>
      )}
    </main>
  );
}
