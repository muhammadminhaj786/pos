import rawConfig from '../../../../pos.config.ts';
import type { Locale } from '../i18n/locales.ts';
import { pickText, type LocalizedText } from '../i18n/localized-text.ts';
import { parseConfig, themeWarnings, type FeatureKey } from './schema.ts';

export * from './schema.ts';

/** The validated /pos.config.ts. A mistake there stops the app with a clear message. */
export const posConfig = parseConfig(rawConfig);

if (!('window' in globalThis)) {
  for (const w of themeWarnings(posConfig.theme)) console.warn(`⚠️  pos.config.ts ${w}`);
}

export const enabledLocales = posConfig.languages.enabled as readonly Locale[];
export const defaultLocale: Locale = posConfig.languages.default;

export const isFeatureEnabled = (key: FeatureKey): boolean => posConfig.features[key];

/** Restaurant name in the given language (falls back to default language, then English). */
export const restaurantName = (locale: Locale) =>
  pickText(posConfig.restaurant.name as LocalizedText, locale, defaultLocale);

/** "Rs 2,450" — Western digits on purpose: they match receipts and banknotes. */
export const formatMoney = (amount: number) =>
  `${posConfig.currency.symbol} ${Math.round(amount).toLocaleString('en-US')}`;
