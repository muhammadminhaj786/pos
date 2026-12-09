import { defineRouting } from 'next-intl/routing';
import { DEFAULT_LOCALE, ENABLED_LOCALES } from '@pos/shared/i18n';

export const routing = defineRouting({
  locales: ENABLED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // Remember the language the cashier picked on this tablet.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
