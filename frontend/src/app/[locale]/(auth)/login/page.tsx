import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { initLocale } from '@/i18n/server';
import { Notice } from '@/components/ui/notice';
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
  if (failed) return <Notice className="m-4 sm:m-6">{t('serverDown')}</Notice>;
  return <LoginForm staff={staff} />;
}

export default async function LoginPage() {
  await initLocale();
  const t = await getTranslations('auth');

  return (
    <main className="flex flex-1 flex-col">
      <TopBar title={t('title')} help="login" />
      <Suspense>
        <StaffLoader />
      </Suspense>
    </main>
  );
}
