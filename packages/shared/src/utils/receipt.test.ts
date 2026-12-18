import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escPos, kitchenTicketText, receiptText, type Receipt } from './receipt.ts';

const base: Receipt = {
  restaurant: 'Raskoh',
  footer: 'Thank you!',
  number: 42,
  where: 'Table 5',
  at: '18/12/2026 20:15',
  lines: [
    { name: { en: 'Chicken Biryani', ur: 'چکن بریانی' }, choices: [{ en: 'Full' }], quantity: 2, unitPrice: 450 },
    { name: { en: 'Very long item name that does not fit on one line' }, choices: [], quantity: 1, unitPrice: 1200 },
  ],
  subtotal: 2100,
  discount: 210,
  discountLabel: 'Discount 10%',
  tax: 0,
  total: 1890,
  payment: { method: 'cash', received: 2000, change: 110 },
  currency: 'Rs',
};

test('bill text: lines fit the paper width, totals and change', () => {
  const text = receiptText(base, 32);
  for (const line of text.trimEnd().split('\n')) assert.ok(line.length <= 32, `too wide: "${line}"`);
  assert.match(text, /2 x Chicken Biryani\s+Rs 900/);
  assert.match(text, /Discount 10%\s+-Rs 210/);
  assert.match(text, /TOTAL\s+Rs 1,890/);
  assert.match(text, /Change\s+Rs 110/);
  assert.doesNotMatch(text, /NOT PAID/);
});

test('a bill before payment says NOT PAID', () => {
  assert.match(receiptText({ ...base, payment: null }), /NOT PAID/);
});

test('kitchen ticket has notes and no prices', () => {
  const text = kitchenTicketText({ number: 7, where: 'Takeaway', at: '20:15', lines: [{ ...base.lines[0]!, note: 'less spicy' }] });
  assert.match(text, /!! less spicy/);
  assert.doesNotMatch(text, /Rs/);
});

test('ESC/POS: reset first, cut last, Urdu letters become ?', () => {
  const bytes = escPos('Hi بریانی\n');
  assert.deepEqual([...bytes.slice(0, 2)], [0x1b, 0x40]);
  assert.deepEqual([...bytes.slice(-4)], [0x1d, 0x56, 66, 0]);
  assert.ok(bytes.includes(63));
});
