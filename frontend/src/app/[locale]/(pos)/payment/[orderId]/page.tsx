import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { Link } from '@/i18n/navigation';

// Placeholder route — see src/features/payment/README.md
// When this page reads `orderId`, wrap that part in <Suspense> (see order/[tableNo]/page.tsx).
export default async function Page() {
  await initLocale();
  const t = await getTranslations();
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('payment.title')} />
      <div className="grid flex-1 place-items-center gap-6 text-2xl text-ink-soft">
        <p>{t('common.comingSoon')}</p>
        <Link href="/tables" className="flex min-h-16 items-center rounded-2xl border-2 border-edge bg-card px-6 font-extrabold text-ink">{t('common.back')}</Link>
      </div>
    </main>
  );
}
