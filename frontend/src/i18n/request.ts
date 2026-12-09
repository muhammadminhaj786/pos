import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  // English is the base: any key missing in ur/bal falls back to English instead of breaking.
  const en = (await import('../../messages/en.json')).default;
  const messages = locale === 'en' ? en : deepMerge(en, await loadMessages(locale));

  return { locale, messages };
});

type Json = { [k: string]: string | Json };

/** A language switched on in pos.config.ts but not translated yet simply shows English. */
async function loadMessages(locale: string): Promise<Json> {
  try {
    return (await import(`../../messages/${locale}.json`)).default;
  } catch {
    console.warn(`No frontend/messages/${locale}.json yet — showing English for "${locale}".`);
    return {};
  }
}

function deepMerge(base: Json, over: Json): Json {
  const out: Json = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = base[k];
    out[k] = typeof v === 'object' && typeof b === 'object' ? deepMerge(b, v) : v;
  }
  return out;
}
