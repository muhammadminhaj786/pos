import { DEFAULT_LOCALE, type AnyLocale } from './locales.ts';

/**
 * Text stored in many languages, e.g. a menu item name.
 * English is required so there is always a fallback.
 */
export type LocalizedText = { en: string } & Partial<Record<AnyLocale, string>>;

/** Pick the best text for a locale: requested → default (Urdu) → English. */
export function pickText(text: LocalizedText, locale: AnyLocale): string {
  return text[locale] || text[DEFAULT_LOCALE] || text.en;
}
