import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { TopBar } from '@/components/layout/top-bar';
import { PaymentScreen } from '@/features/payment';
import { initLocale } from '@/i18n/server';

export default async function Page({ params }: PageProps<'/[locale]/payment/[orderId]'>) {
  await initLocale();
  const t = await getTranslations('payment');
  return (
    <main className="flex h-dvh flex-col bg-paper">
      <TopBar title={t('title')} help="payment" back={{ href: '/tables' }} />
      {/* orderId is only known at request time → read it inside Suspense (Cache Components). */}
      <Suspense fallback={null}>
        <PaymentLoader params={params} />
      </Suspense>
    </main>
  );
}

async function PaymentLoader({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  if (!/^[0-9a-f]{24}$/i.test(orderId)) notFound();
  return <PaymentScreen orderId={orderId} />;
}
