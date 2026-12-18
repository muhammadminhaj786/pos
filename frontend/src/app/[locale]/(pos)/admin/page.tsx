import { redirect } from '@/i18n/navigation';
import { initLocale } from '@/i18n/server';

/** /admin → the first manager screen (today's report). */
export default async function AdminPage() {
  const locale = await initLocale();
  redirect({ href: '/admin/reports', locale });
}
