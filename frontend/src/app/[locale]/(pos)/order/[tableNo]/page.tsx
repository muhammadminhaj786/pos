import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Notice } from '@/components/ui/notice';
import { TopBar } from '@/components/layout/top-bar';
import { getMenu, OrderScreen, OrderSkeleton, parseOrderTarget, type Menu } from '@/features/order';
import { initLocale } from '@/i18n/server';

export default async function Page({ params, searchParams }: PageProps<'/[locale]/order/[tableNo]'>) {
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
        <OrderLoader params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function OrderLoader({
  params,
  searchParams,
}: {
  params: Promise<{ tableNo: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { tableNo } = await params;
  const { id } = await searchParams;
  // /order/takeaway?id=… opens an existing takeaway or delivery order.
  const orderId = typeof id === 'string' && /^[0-9a-f]{24}$/i.test(id) ? id : undefined;
  const target = parseOrderTarget(tableNo);
  if (!target) notFound();

  const t = await getTranslations();
  const isTable = target.type === 'dine_in';
  const isNew = !isTable && !orderId;
  const title = isTable
    ? t('order.table', { table: target.tableNo })
    : t(target.type === 'takeaway' ? (isNew ? 'order.takeawayTitle' : 'tables.takeaway') : isNew ? 'order.deliveryTitle' : 'tables.delivery');
  const panelTitle = isTable ? t('order.table', { table: target.tableNo }) : t(target.type === 'takeaway' ? 'tables.takeaway' : 'tables.delivery');

  let menu: Menu | null = null;
  try {
    menu = await getMenu();
  } catch {
    // shown below
  }

  return (
    <>
      <TopBar title={title} help="order" back={{ href: isTable ? '/tables' : `/tables?type=${target.type}` }} />
      {menu ? (
        <OrderScreen menu={menu} target={target} orderId={orderId} panelTitle={panelTitle} />
      ) : (
        <Notice className="m-4 sm:m-6">{t('common.serverDown')}</Notice>
      )}
    </>
  );
}
