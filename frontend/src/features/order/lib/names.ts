import { pickText, type LocalizedText, type Locale } from '@pos/shared/i18n';

/**
 * Main name in the screen language, plus the name in the other script as a helper line
 * (English under Urdu/Balochi, Urdu under English). Staff who read only one script still find the item.
 * Balochi and other Arabic-script languages fall back to Urdu before English.
 */
export function names(text: LocalizedText, locale: Locale) {
  const main = pickText(text, locale, locale === 'en' ? undefined : 'ur');
  const other = locale === 'en' ? text.ur : text.en;
  return { main, other: other && other !== main ? other : null };
}

const ARABIC_SCRIPT = /[؀-ۿݐ-ݿ]/;

/**
 * Line height + breathing room for a piece of text by its script. Nastaliq (Urdu, Balochi) has
 * strokes that reach high above, far below and SIDEWAYS past the text box (the top bar of ک).
 * Inside line-clamp / truncate (which hide overflow) they get cut off and "کولڈ" reads as "لولڈ".
 * The negative margin gives that room without moving the text.
 */
export const leadingFor = (text: string) =>
  ARABIC_SCRIPT.test(text) ? 'leading-[1.9] pt-[0.4em] px-[0.35em] -mx-[0.35em]' : 'leading-snug';
