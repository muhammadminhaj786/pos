import type { Locale } from '@pos/shared/i18n';
import type en from '../../messages/en.json';

/** Typed translation keys: t('tables.title') autocompletes, typos fail the build. */
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof en;
  }
}
