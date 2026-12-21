import { pickText, type Locale, type LocalizedText } from '@pos/shared/i18n';

/** Name in the screen language; Urdu before English for the other Arabic-script languages. */
export const localName = (text: LocalizedText, locale: string) =>
  pickText(text, locale as Locale, locale === 'en' ? undefined : 'ur');

/** Text boxes on manager screens (the Input component carries the look). */
export const field = 'h-12 w-full text-lg';
