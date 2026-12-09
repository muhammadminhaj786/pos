import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { mockTables, OrderTypeTabs, TableGrid } from '@/features/tables';

export default async function TablesPage() {
  await initLocale();
  const t = await getTranslations('tables');

  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('title')} />
      <div className="flex flex-1 gap-5 p-5">
        <OrderTypeTabs />
        <TableGrid tables={mockTables} />
      </div>
    </main>
  );
}
