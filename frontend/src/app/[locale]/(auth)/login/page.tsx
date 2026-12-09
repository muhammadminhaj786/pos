import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { TopBar } from '@/components/layout/top-bar';
import { getStaff, LoginForm, type StaffTile } from '@/features/auth';

async function StaffLoader() {
  let staff: StaffTile[] = [];
  let failed = false;
  try {
    staff = await getStaff();
  } catch {
    failed = true;
  }
  const t = await getTranslations('common');
  if (failed) return <p role="alert" className="m-6 rounded-xl border-2 border-danger bg-danger-tint p-4 text-xl font-bold text-danger">{t('serverDown')}</p>;
  return <LoginForm staff={staff} />;
}

export default async function LoginPage() {
  await initLocale();
  const t = await getTranslations('auth');

  return (
    <main className="flex flex-1 flex-col">
      <TopBar title={t('title')} />
      <Suspense>
        <StaffLoader />
      </Suspense>
    </main>
  );
}
