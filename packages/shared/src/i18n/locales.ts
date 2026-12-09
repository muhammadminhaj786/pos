/**
 * Single source of truth for languages, used by both frontend and backend.
 *
 * To turn on a planned language:
 *   1. move it from PLANNED_LOCALES to ENABLED_LOCALES
 *   2. add frontend/messages/<code>.json
 *   3. (optional) fill menu item names for that code in the database
 */
export const ENABLED_LOCALES = ['en', 'ur', 'bal'] as const;
export const PLANNED_LOCALES = ['ps', 'pnb'] as const;

export type Locale = (typeof ENABLED_LOCALES)[number];
export type AnyLocale = Locale | (typeof PLANNED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ur';

type LocaleMeta = {
  /** Name written in the language itself — shown in the language switcher. */
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  /** Font family key the frontend maps to a loaded font. */
  script: 'latin' | 'arabic';
};

export const LOCALE_META: Record<AnyLocale, LocaleMeta> = {
  en: { nativeName: 'English', englishName: 'English', dir: 'ltr', script: 'latin' },
  ur: { nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl', script: 'arabic' },
  bal: { nativeName: 'بلوچی', englishName: 'Balochi', dir: 'rtl', script: 'arabic' },
  ps: { nativeName: 'پښتو', englishName: 'Pashto', dir: 'rtl', script: 'arabic' },
  // Punjabi (Shahmukhi script) — ISO 639-3 "pnb"
  pnb: { nativeName: 'پنجابی', englishName: 'Punjabi', dir: 'rtl', script: 'arabic' },
};

export const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && (ENABLED_LOCALES as readonly string[]).includes(v);

export const getDir = (locale: AnyLocale) => LOCALE_META[locale].dir;
