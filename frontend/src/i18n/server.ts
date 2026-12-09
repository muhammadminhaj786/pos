import 'server-only';
import { locale as rootLocale } from 'next/root-params';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@pos/shared/i18n';

/**
 * Call at the top of every page/layout under [locale].
 * Reads ONLY the root [locale] param (next/root-params), so pages with other
 * dynamic params (e.g. /order/[tableNo]) can still be prerendered with Cache Components.
 * The value was already validated in app/[locale]/layout.tsx.
 */
export async function initLocale(): Promise<Locale> {
  const locale = (await rootLocale()) as Locale;
  setRequestLocale(locale);
  return locale;
}
