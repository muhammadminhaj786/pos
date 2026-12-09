import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfig, themeWarnings } from './schema.ts';
import { formatMoney, posConfig } from './index.ts';
import { pickText } from '../i18n/localized-text.ts';
import { contrastRatio } from '../utils/color.ts';

const base = { restaurant: { name: { en: 'Test' } }, languages: { enabled: ['en'], default: 'en' } };

test('the real pos.config.ts is valid', () => {
  assert.ok(posConfig.restaurant.name.en);
});

test('defaults fill in theme, features and currency', () => {
  const c = parseConfig(base);
  assert.equal(c.theme.primary, '#166534');
  assert.equal(c.features.delivery, true);
  assert.equal(c.currency.symbol, 'Rs');
  assert.equal(c.restaurant.tableCount, 12);
});

test('primaryDark is derived from primary when left out', () => {
  const c = parseConfig({ ...base, theme: { primary: '#336699' } });
  assert.match(c.theme.primaryDark, /^#[0-9A-F]{6}$/);
  assert.notEqual(c.theme.primaryDark, '#336699');
});

test('default language must be enabled', () => {
  assert.throws(() => parseConfig({ ...base, languages: { enabled: ['en'], default: 'ur' } }), /languages\.enabled/);
});

test('typo in a feature name is rejected', () => {
  assert.throws(() => parseConfig({ ...base, features: { delivry: false } }), /delivry/);
});

test('cannot switch off every order type', () => {
  assert.throws(() => parseConfig({ ...base, features: { dineIn: false, takeaway: false, delivery: false } }));
});

test('hard-to-read primary colour gives a warning', () => {
  const c = parseConfig({ ...base, theme: { primary: '#FFEE58' } });
  assert.ok(themeWarnings(c.theme).some((w) => w.includes('primary')));
  assert.equal(themeWarnings(parseConfig(base).theme).length, 0);
});

test('helpers', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
  assert.match(formatMoney(2450), /2,450$/);
  assert.equal(pickText({ en: 'Chicken Biryani', ur: 'چکن بریانی' }, 'bal', 'ur'), 'چکن بریانی');
  assert.equal(pickText({ en: 'Naan' }, 'bal', 'ur'), 'Naan');
});
