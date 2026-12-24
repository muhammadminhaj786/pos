import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { isFeatureEnabled } from '@pos/shared/config';
import { TopBar } from '@/components/layout/top-bar';
import { ReceiptView } from '@/features/receipt';
import { initLocale } from '@/i18n/server';

export default async function Page({ params }: PageProps<'/[locale]/receipt/[orderId]'>) {
  await initLocale();
  const t = await getTranslations('receipt');
  return (
    <main className="flex h-dvh flex-col print:h-auto">
      <div className="print:hidden">
        <TopBar title={t('title')} help="receipt" back={{ href: '/tables' }} />
      </div>
      {isFeatureEnabled('receiptPrinting') ? (
        // orderId is only known at request time → read it inside Suspense (Cache Components).
        <Suspense fallback={null}>
          <ReceiptLoader params={params} />
        </Suspense>
      ) : (
        <p className="p-10 text-center text-2xl">{t('turnedOff')}</p>
      )}
    </main>
  );
}

async function ReceiptLoader({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!/^[0-9a-f]{24}$/i.test(orderId)) notFound();
  return <ReceiptView orderId={orderId} />;
}
