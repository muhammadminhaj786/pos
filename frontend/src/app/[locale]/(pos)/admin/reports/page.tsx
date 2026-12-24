import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { AdminNav, ManagerOnly, ReportsAdmin } from '@/features/admin';

export default async function AdminReportsPage() {
  await initLocale();
  const t = await getTranslations('admin');
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('title')} help="admin" back={{ href: '/tables' }} />
      <AdminNav active="reports" />
      <ManagerOnly>
        <ReportsAdmin />
      </ManagerOnly>
    </main>
  );
}
