import type { Locale } from './locales.ts';

/**
 * Text stored in many languages, e.g. a menu item name.
 * English is required so there is always a fallback.
 */
export type LocalizedText = { en: string } & Partial<Record<Locale, string>>;

/** Pick the best text for a locale: requested → fallback (e.g. the default language) → English. */
export function pickText(text: LocalizedText, locale: Locale, fallback?: Locale): string {
  return text[locale] || (fallback && text[fallback]) || text.en;
}
