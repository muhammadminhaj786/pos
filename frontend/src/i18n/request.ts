import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  // English is the base: any key missing in ur/bal falls back to English instead of breaking.
  const en = (await import('../../messages/en.json')).default;
  const messages =
    locale === 'en' ? en : deepMerge(en, (await import(`../../messages/${locale}.json`)).default);

  return { locale, messages };
});

type Json = { [k: string]: string | Json };
function deepMerge(base: Json, over: Json): Json {
  const out: Json = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = base[k];
    out[k] = typeof v === 'object' && typeof b === 'object' ? deepMerge(b, v) : v;
  }
  return out;
}
