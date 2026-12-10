import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultChoiceIds, priceItem } from './pricing.ts';

const biryani = {
  price: 450,
  optionGroups: [
    {
      id: 'size',
      name: { en: 'Size' },
      kind: 'one' as const,
      choices: [
        { id: 'full', name: { en: 'Full' }, priceDelta: 0 },
        { id: 'half', name: { en: 'Half' }, priceDelta: -200 },
      ],
    },
    {
      id: 'extra',
      name: { en: 'Add extra' },
      kind: 'many' as const,
      choices: [
        { id: 'raita', name: { en: 'Raita' }, priceDelta: 80 },
        { id: 'egg', name: { en: 'Egg' }, priceDelta: 60 },
      ],
    },
  ],
};

test('no choices sent → first "pick one" choice is used', () => {
  const r = priceItem(biryani);
  assert.ok(r.ok);
  assert.equal(r.unitPrice, 450);
  assert.deepEqual(r.choices.map((c) => c.id), ['full']);
});

test('half + raita + egg', () => {
  const r = priceItem(biryani, ['half', 'raita', 'egg']);
  assert.ok(r.ok);
  assert.equal(r.unitPrice, 450 - 200 + 80 + 60);
});

test('two sizes, unknown option and negative price are refused', () => {
  assert.equal(priceItem(biryani, ['half', 'full']).ok, false);
  const unknown = priceItem(biryani, ['cheese']);
  assert.ok(!unknown.ok && unknown.code === 'UNKNOWN_CHOICE');
  const cheap = priceItem({ ...biryani, price: 100 }, ['half']);
  assert.ok(!cheap.ok && cheap.code === 'NEGATIVE_PRICE');
});

test('defaultChoiceIds picks the first choice of each "pick one" group', () => {
  assert.deepEqual(defaultChoiceIds(biryani), ['full']);
});
