import { getTranslations } from 'next-intl/server';
import { isFeatureEnabled } from '@pos/shared/config';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { KitchenBoard } from '@/features/kitchen';

export default async function KitchenPage() {
  await initLocale();
  const t = await getTranslations('kitchen');
  return (
    <main className="flex h-dvh flex-col">
      <TopBar title={t('title')} help="kitchen" back={{ href: '/tables', hideFor: ['kitchen'] }} />
      {isFeatureEnabled('kitchenDisplay') ? <KitchenBoard /> : <p className="p-10 text-center text-2xl">{t('turnedOff')}</p>}
    </main>
  );
}
