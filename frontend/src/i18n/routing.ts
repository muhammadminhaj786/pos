import { defineRouting } from 'next-intl/routing';
import { defaultLocale, enabledLocales } from '@pos/shared/config';

/** Languages come from /pos.config.ts → languages. */
export const routing = defineRouting({
  locales: enabledLocales,
  defaultLocale,
  // Remember the language the cashier picked on this tablet.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
