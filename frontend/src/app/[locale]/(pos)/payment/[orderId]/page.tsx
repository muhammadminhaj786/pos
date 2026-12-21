import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';

// Placeholder route — see src/features/payment/README.md
// When this page reads `orderId`, wrap that part in <Suspense> (see order/[tableNo]/page.tsx).
export default async function Page() {
  await initLocale();
  const t = await getTranslations();
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('payment.title')} help="payment" />
      <EmptyState
        emoji="🧾"
        title={t('common.comingSoon')}
        className="flex-1 content-center"
        action={
          <Button asChild size="lg">
            <Link href="/tables">
              <Icon name="back" className="rtl:rotate-180" /> {t('common.back')}
            </Link>
          </Button>
        }
      />
    </main>
  );
}
