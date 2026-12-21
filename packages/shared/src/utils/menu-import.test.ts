import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMatch, nameSimilarity, parseMenuLines, priceOf, type OcrLine } from './menu-import.ts';

// Real text-reader output (tesseract eng+urd) for two test menu photos: one in Nastaliq, one in Naskh.
const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as OcrLine[];

test('price words: rupee signs, /-, commas and Urdu digits', () => {
  assert.equal(priceOf('450'), 450);
  assert.equal(priceOf('450/-'), 450);
  assert.equal(priceOf('Rs.1,200'), 1200);
  assert.equal(priceOf('۴۵۰'), 450);
  assert.equal(priceOf('Tikka'), null);
  assert.equal(priceOf('0'), null);
});

test('photo of a Nastaliq menu: English names, prices and headings; unsure Urdu left empty', () => {
  const rows = parseMenuLines(fixture('menu-photo'));
  assert.deepEqual(
    rows.map((r) => [r.en, r.price, r.section]),
    [
      ['Test Malai Tikka', 690, 'BBQ'],
      ['Test Reshmi Boti', 740, 'BBQ'],
      ['Zarda', 320, 'SWEET'],
      ['Test Shahi Kheer', 260, 'SWEET'],
      ['Test Mango Shake', 350, 'DRINKS'],
      ['Test Mint Margarita', 280, 'DRINKS'],
    ],
  );
  // Nastaliq is read badly, so no half-right Urdu names are offered.
  assert.ok(rows.every((r) => r.ur === ''));
});

test('Naskh menu: Urdu names are read in the right order', () => {
  const rows = parseMenuLines(fixture('menu-naskh'));
  assert.equal(rows.length, 6);
  assert.equal(rows[0]!.ur, 'ٹیسٹ ملائی تکہ');
  assert.equal(rows[4]!.ur, 'ٹیسٹ مینگو شیک');
});

test('cut-short or mixed Urdu is left empty, and a digit inside the Urdu is not a price', () => {
  const rows = parseMenuLines(fixture('menu2-naskh'));
  const byName = Object.fromEntries(rows.map((r) => [r.en, r]));
  assert.equal(byName['Test Gajar Halwa']!.ur, ''); // only "ٹیسٹ" was read
  assert.deepEqual(byName['Test Gajar Halwa']!.otherPrices, []); // "28" sat inside the Urdu name
  assert.equal(byName['Test Banana Shake']!.ur, ''); // Latin letters mixed into the Urdu
  assert.equal(byName['Test Oreo Shake']!.ur, 'ٹیسٹ اوریو شیک');
  assert.equal(byName['Test Oreo Shake']!.section, 'SHAKES');
});

test('two prices on a line: the last is the price, the others are kept to show', () => {
  const w = (text: string, x0: number) => ({ text, confidence: 95, x0, x1: x0 + text.length * 18 });
  const rows = parseMenuLines([
    { height: 40, words: [w('KARAHI', 50)] },
    { height: 40, words: [w('Chicken', 50), w('Karahi', 200), w('Rs.', 700), w('1000', 760), w('1900/-', 900)] },
    { height: 40, words: [w('Naan', 50), w('.......', 150), w('40', 900)] },
  ]);
  assert.deepEqual(rows, [
    { en: 'Chicken Karahi', ur: '', price: 1900, otherPrices: [1000], section: 'KARAHI' },
    { en: 'Naan', ur: '', price: 40, otherPrices: [], section: 'KARAHI' },
  ]);
});

test('matching: small misreads still match, other dishes do not', () => {
  const items = [
    { id: 'a', name: { en: 'Chicken Karahi', ur: 'چکن کڑاہی' } },
    { id: 'b', name: { en: 'Mutton Karahi' } },
    { id: 'c', name: { en: 'Zarda', ur: 'زردہ' } },
  ];
  assert.equal(findMatch({ en: 'Chicken Karahl', ur: '' }, items)?.id, 'a');
  assert.equal(findMatch({ en: 'chicken  karahi.', ur: '' }, items)?.id, 'a');
  assert.equal(findMatch({ en: '', ur: 'زردہ' }, items)?.id, 'c');
  assert.equal(findMatch({ en: 'White Karahi', ur: '' }, items), null);
  // One letter apart in a long name is a misread; two letters apart is another dish.
  assert.equal(findMatch({ en: 'Test Kalmi Tikka', ur: '' }, [{ id: 'm', name: { en: 'Test Malai Tikka' } }]), null);
  assert.ok(nameSimilarity('Chicken Karahi', 'Mutton Karahi') < 0.85);
});
