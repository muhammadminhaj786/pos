import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderTotals } from './order-totals.ts';

const lines = [
  { unitPrice: 450, quantity: 2 },
  { unitPrice: 120, quantity: 1 },
  { unitPrice: 300, quantity: 1, status: 'void' },
];

test('removed (void) lines are not charged', () => {
  assert.deepEqual(orderTotals(lines), { subtotal: 1020, discount: 0, tax: 0, total: 1020 });
});

test('percent discount rounds to whole rupees', () => {
  assert.deepEqual(orderTotals(lines, { kind: 'percent', value: 15 }), { subtotal: 1020, discount: 153, tax: 0, total: 867 });
});

test('amount discount never goes below zero', () => {
  assert.equal(orderTotals(lines, { kind: 'amount', value: 5000 }).total, 0);
});

test('tax is charged on the amount after discount', () => {
  // 1020 − 20 = 1000, 16% → 160
  assert.deepEqual(orderTotals(lines, { kind: 'amount', value: 20 }, 16), { subtotal: 1020, discount: 20, tax: 160, total: 1160 });
});
