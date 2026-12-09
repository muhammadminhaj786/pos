import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRs } from './money.ts';
import { pickText } from '../i18n/localized-text.ts';

test('formatRs uses western digits and thousands separators', () => {
  assert.equal(formatRs(2450), 'Rs 2,450');
});

test('pickText falls back to Urdu, then English', () => {
  const name = { en: 'Chicken Biryani', ur: 'چکن بریانی' };
  assert.equal(pickText(name, 'bal'), 'چکن بریانی');
  assert.equal(pickText({ en: 'Naan' }, 'bal'), 'Naan');
});
