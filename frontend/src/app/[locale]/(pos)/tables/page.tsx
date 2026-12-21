import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { isFeatureEnabled } from '@pos/shared/config';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { OrderTypeTabs, TablesBoard, type BoardType } from '@/features/tables';

/** ?type=takeaway / ?type=delivery shows those open orders; no type = dine-in tables. */
function pickType(raw: unknown): BoardType {
  if (raw === 'takeaway' && isFeatureEnabled('takeaway')) return 'takeaway';
  if (raw === 'delivery' && isFeatureEnabled('delivery')) return 'delivery';
  if (isFeatureEnabled('dineIn')) return 'dine_in';
  return isFeatureEnabled('takeaway') ? 'takeaway' : 'delivery';
}

export default async function TablesPage({ searchParams }: PageProps<'/[locale]/tables'>) {
  await initLocale();
  const t = await getTranslations('tables');

  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('title')} help="tables" />
      {/* The ?type= part is only known at request time → stream inside Suspense (Cache Components). */}
      <Suspense fallback={<div className="flex-1" />}>
        <Board searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Board({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const type = pickType((await searchParams).type);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:gap-4 sm:p-4 lg:flex-row lg:gap-5 lg:p-5">
      <OrderTypeTabs active={type} />
      <TablesBoard type={type} />
    </div>
  );
}
