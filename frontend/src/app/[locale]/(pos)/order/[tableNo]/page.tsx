import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { TopBar } from '@/components/layout/top-bar';
import { getMenu, OrderScreen, OrderSkeleton, parseOrderTarget, type Menu } from '@/features/order';
import { initLocale } from '@/i18n/server';

export default async function Page({ params }: PageProps<'/[locale]/order/[tableNo]'>) {
  await initLocale();
  return (
    <main className="flex h-dvh flex-col">
      {/* tableNo and the menu are only known at request time → stream inside Suspense (Cache Components). */}
      <Suspense
        fallback={
          <>
            <div className="h-16 shrink-0 bg-topbar" />
            <OrderSkeleton />
          </>
        }
      >
        <OrderLoader params={params} />
      </Suspense>
    </main>
  );
}

async function OrderLoader({ params }: { params: Promise<{ tableNo: string }> }) {
  const { tableNo } = await params;
  const target = parseOrderTarget(tableNo);
  if (!target) notFound();

  const t = await getTranslations();
  const isTable = target.type === 'dine_in';
  const title = isTable ? t('order.title', { table: target.tableNo }) : t(target.type === 'takeaway' ? 'order.takeawayTitle' : 'order.deliveryTitle');
  const panelTitle = isTable ? t('order.table', { table: target.tableNo }) : t(target.type === 'takeaway' ? 'tables.takeaway' : 'tables.delivery');

  let menu: Menu | null = null;
  try {
    menu = await getMenu();
  } catch {
    // shown below
  }

  return (
    <>
      <TopBar title={title} />
      {menu ? (
        <OrderScreen menu={menu} target={target} panelTitle={panelTitle} />
      ) : (
        <p role="alert" className="m-6 rounded-xl border-2 border-danger bg-danger-tint p-4 text-xl font-bold text-danger">
          {t('common.serverDown')}
        </p>
      )}
    </>
  );
}
