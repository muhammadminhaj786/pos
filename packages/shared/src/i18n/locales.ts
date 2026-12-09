/**
 * Every language the code knows how to show.
 * Which ones are switched ON, and the default, is set in /pos.config.ts → `languages`.
 */
export const SUPPORTED_LOCALES = ['en', 'ur', 'bal', 'ps', 'pnb'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
/** @deprecated use Locale */
export type AnyLocale = Locale;

type LocaleMeta = {
  /** Name written in the language itself — shown in the language switcher. */
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  /** Font family key the frontend maps to a loaded font. */
  script: 'latin' | 'arabic';
};

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { nativeName: 'English', englishName: 'English', dir: 'ltr', script: 'latin' },
  ur: { nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl', script: 'arabic' },
  bal: { nativeName: 'بلوچی', englishName: 'Balochi', dir: 'rtl', script: 'arabic' },
  ps: { nativeName: 'پښتو', englishName: 'Pashto', dir: 'rtl', script: 'arabic' },
  // Punjabi (Shahmukhi script) — ISO 639-3 "pnb"
  pnb: { nativeName: 'پنجابی', englishName: 'Punjabi', dir: 'rtl', script: 'arabic' },
};

export const isSupportedLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(v);

export const getDir = (locale: Locale) => LOCALE_META[locale].dir;
