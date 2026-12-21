/**
 * Menu photo import: turns the text read from a printed menu into dish rows, and
 * finds which rows are dishes already on the menu.
 *
 * The text reading itself happens in the manager's browser (frontend, tesseract.js).
 * This file only works on its result, so it is plain code that tests can run.
 */

/** One word as the text reader saw it. x0/x1 are pixels from the left of the photo. */
export type OcrWord = { text: string; confidence: number; x0: number; x1: number };
/** One printed line: its words from left to right, and the line height in pixels. */
export type OcrLine = { words: OcrWord[]; height: number };

export type ParsedRow = {
  /** English name ("" when the line only had Urdu). */
  en: string;
  /** Urdu name ("" when none was read clearly). */
  ur: string;
  /** Whole rupees: the last price on the line. */
  price: number;
  /** Other prices on the same line (e.g. Half / Full), so the manager can see them. */
  otherPrices: number[];
  /** The heading this dish was printed under, if any. */
  section: string | null;
};

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toAsciiDigits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(URDU_DIGITS.includes(d) ? URDU_DIGITS.indexOf(d) : ARABIC_DIGITS.indexOf(d)));

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN = /[A-Za-z]/;
/** Words that only say "price" or "rupees": dropped from names. */
const MONEY_WORDS = /^(rs\.?|rs\/?-?|pkr|rupees?|روپے|روپیہ|روپئے|\/-|-\/)$/i;
/** The reader often turns a dot leader (.....) or underline into these. */
const LEADER = /^[.\-_·•…:|=~*]+$/;

/** A price word: "450", "450/-", "Rs.450", "1,200", "۴۵۰". Returns null when the word is not a price. */
export function priceOf(word: string): number | null {
  const w = toAsciiDigits(word).replace(/^(rs\.?|pkr)/i, '').replace(/(\/-|-\/|\/=|\.-)$/, '').replace(/[,،]/g, '');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(w)) return null;
  const n = Math.round(Number(w));
  return n > 0 ? n : null;
}

/** Cleans a name: no stray symbols at the ends, single spaces. */
const tidy = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N})]+$/gu, '')
    .trim();

/**
 * Splits a line into runs of words that sit close together. Menus print the English name,
 * the Urdu name and the price in separate columns, so a wide gap means a new column.
 */
function columns(line: OcrLine): OcrWord[][] {
  const gap = Math.max(line.height * 1.4, 12);
  const out: OcrWord[][] = [];
  let right = -Infinity;
  // Urdu words come in reading order (right to left), so sort by position first.
  for (const w of [...line.words].sort((a, b) => a.x0 - b.x0)) {
    if (w.x0 - right > gap) out.push([w]);
    else out[out.length - 1]!.push(w);
    right = Math.max(right, w.x1);
  }
  return out;
}

/** Below this the reader is usually guessing at an English word. */
const MIN_CONFIDENCE = 55;
/**
 * Urdu is kept only when every word is read this surely. Printed Naskh passes;
 * Nastaliq (the usual menu calligraphy) mostly does not, and a half-right Urdu name is worse than an empty box.
 */
const MIN_URDU_CONFIDENCE = 80;
/** A heading starts a group, so it must be read surely: a two-letter smudge is not a heading. */
const sureHeading = (words: OcrWord[]) => words.some((w) => w.confidence >= 80 && /\p{L}{3}/u.test(w.text));

/** Prices below this are almost always a misread letter or a list number. */
const MIN_PRICE = 10;
const BIDI_MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Reads dish rows from the printed lines.
 *  - A line with a price is a dish: the first Latin run is the English name, the Arabic-script run is the Urdu name.
 *  - A short line with no price is a heading ("BBQ", "میٹھا"); following dishes are put under it.
 *  - Words the reader was unsure of are left out, so the manager types them instead of fixing nonsense.
 */
export function parseMenuLines(lines: OcrLine[]): ParsedRow[] {
  const rows: ParsedRow[] = [];
  let section: string | null = null;

  for (const line of lines) {
    const words = line.words
      .map((w) => ({ ...w, text: w.text.replace(BIDI_MARKS, '').trim() }))
      .filter((w) => w.text && !LEADER.test(w.text));
    if (!words.length) continue;

    // A number printed inside the Urdu name is a misread letter, not a price.
    const arabicWords = words.filter((w) => ARABIC_SCRIPT.test(w.text));
    const urduFrom = Math.min(...arabicWords.map((w) => w.x0));
    const urduTo = Math.max(...arabicWords.map((w) => w.x1));
    const insideUrdu = (w: OcrWord) => (w.x0 + w.x1) / 2 > urduFrom && (w.x0 + w.x1) / 2 < urduTo;

    const prices: number[] = [];
    const named: OcrWord[] = [];
    for (const w of words) {
      const p = priceOf(w.text);
      if (p !== null && !insideUrdu(w)) {
        if (p >= MIN_PRICE && w.confidence >= 40) prices.push(p);
      } else if (!MONEY_WORDS.test(w.text)) named.push(w);
    }

    let en = '';
    let ur = '';
    for (const col of columns({ ...line, words: named })) {
      const all = col.map((w) => w.text).join(' ');
      // A column is Urdu when most of its letters are Arabic script.
      const arabic = [...all].filter((c) => ARABIC_SCRIPT.test(c)).length;
      const latin = [...all].filter((c) => LATIN.test(c)).length;
      if (arabic > latin) {
        const urduWords = col.filter((w) => ARABIC_SCRIPT.test(w.text));
        // Any unsure word, or a Latin letter or digit mixed in, means part of the name was misread.
        if (ur || urduWords.length !== col.length || col.some((w) => w.confidence < MIN_URDU_CONFIDENCE)) continue;
        // Right to left: the rightmost word is read first.
        const text = tidy(urduWords.sort((a, b) => b.x0 - a.x0).map((w) => w.text).join(' '));
        if ([...text].filter((c) => ARABIC_SCRIPT.test(c)).length >= 2) ur = text;
      } else if (!en) {
        const text = tidy(col.filter((w) => w.confidence >= MIN_CONFIDENCE && !ARABIC_SCRIPT.test(w.text)).map((w) => w.text).join(' '));
        if ([...text].filter((c) => LATIN.test(c)).length >= 2) en = text;
      }
    }

    // The reader sometimes skips an Urdu word it could not see. Fewer Urdu words than English ones
    // usually means a name cut short ("ٹیسٹ" for "Test Gajar Halwa"), so it is not offered.
    if (en && ur && ur.split(' ').length < en.split(' ').length) ur = '';

    if (prices.length) {
      if (!en && !ur) continue; // a price with no readable name: nothing useful to show
      const price = prices[prices.length - 1]!;
      rows.push({ en, ur, price, otherPrices: prices.slice(0, -1), section });
    } else if ((en || ur) && (en || ur).length <= 40 && [...(en || ur)].filter((c) => /\p{L}/u.test(c)).length >= 3 && sureHeading(words)) {
      // A heading. Titles like "RASKOH MENU" also land here; they only become a group if dishes follow.
      section = en || ur;
    }
  }
  return rows;
}

// ── Matching rows to dishes already on the menu ─────────────────────────

/** Lower case, letters and digits only, so "Chicken  Biryani." matches "chicken biryani". */
export const nameKey = (s: string) =>
  toAsciiDigits(s)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic short-vowel marks
    .replace(/[^\p{L}\p{N}]+/gu, '');

function editDistance(a: string, b: string) {
  if (a === b) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length]!;
}

/** 1 = same, 0 = nothing alike. */
export function nameSimilarity(a: string, b: string) {
  const x = nameKey(a);
  const y = nameKey(b);
  if (!x || !y) return 0;
  return 1 - editDistance(x, y) / Math.max(x.length, y.length);
}

type Named = { id: string; name: { en: string; ur?: string } };

/**
 * The existing dish this row most likely is, or null.
 * Close is enough (the reader can get a letter wrong), but not so loose that
 * "Kalmi Tikka" picks "Malai Tikka": a wrong match would change another dish's price.
 */
export function findMatch<T extends Named>(row: { en: string; ur: string }, items: T[], threshold = 0.9): T | null {
  let best: T | null = null;
  let bestScore = 0;
  for (const item of items) {
    const score = Math.max(
      row.en ? nameSimilarity(row.en, item.name.en) : 0,
      row.ur && item.name.ur ? nameSimilarity(row.ur, item.name.ur) : 0,
    );
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return bestScore >= threshold ? best : null;
}
