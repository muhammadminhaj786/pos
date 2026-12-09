import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { Link } from '@/i18n/navigation';

// Placeholder route — see src/features/order/README.md
export default async function Page({ params }: PageProps<'/[locale]/order/[tableNo]'>) {
  await initLocale();
  return (
    <main className="flex h-dvh flex-col">
      {/* tableNo is only known at request time → stream it inside Suspense (Cache Components). */}
      <Suspense fallback={<div className="h-16 bg-ink" />}>
        <OrderTopBar params={params} />
      </Suspense>
      <ComingSoon />
    </main>
  );
}

async function OrderTopBar({ params }: { params: Promise<{ tableNo: string }> }) {
  const { tableNo } = await params;
  const t = await getTranslations('order');
  return <TopBar title={t('title', { table: tableNo })} />;
}

async function ComingSoon() {
  const t = await getTranslations('common');
  return (
    <div className="grid flex-1 place-items-center gap-6 text-2xl text-ink-soft">
      <p>{t('comingSoon')}</p>
      <Link href="/tables" className="flex min-h-16 items-center rounded-2xl border-2 border-edge bg-card px-6 font-extrabold text-ink">{t('back')}</Link>
    </div>
  );
}
