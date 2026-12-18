import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post, staffId } from './helpers.ts';

test('discount: needs a manager, follows the bill, can be taken off, counts in the report', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani'); // 450
  const usmanId = await staffId(app, 'Usman');

  const order = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 5, lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;

  const noPin = await post(app, ali, `/orders/${order.id}/discount`, { kind: 'percent', value: 10, reason: 'Regular customer' });
  assert.equal(noPin.body.error.code, 'MANAGER_PIN_REQUIRED');
  const wrong = await post(app, ali, `/orders/${order.id}/discount`, { kind: 'percent', value: 10, reason: 'Regular', managerId: usmanId, managerPin: '0000' });
  assert.equal(wrong.body.error.code, 'WRONG_MANAGER_PIN');
  assert.equal((await post(app, usman, `/orders/${order.id}/discount`, { kind: 'percent', value: 150, reason: 'x' })).status, 400);

  const ten = await post(app, ali, `/orders/${order.id}/discount`, { kind: 'percent', value: 10, reason: 'Regular customer', managerId: usmanId, managerPin: '9999' });
  assert.equal(ten.body.subtotal, 900);
  assert.equal(ten.body.discount.amount, 90);
  assert.equal(ten.body.discount.approvedByName, 'Usman');
  assert.equal(ten.body.total, 810);

  // More food: 10% of the new subtotal.
  const more = await post(app, ali, `/orders/${order.id}/lines`, { lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true });
  assert.equal(more.body.discount.amount, 135);
  assert.equal(more.body.total, 1215);

  // A fixed amount can never take the bill below zero.
  const big = await post(app, usman, `/orders/${order.id}/discount`, { kind: 'amount', value: 5000, reason: "Owner's guest" });
  assert.equal(big.body.total, 0);

  const off = await post(app, ali, `/orders/${order.id}/discount/remove`);
  assert.equal(off.body.discount, null);
  assert.equal(off.body.total, 1350);

  await post(app, usman, `/orders/${order.id}/discount`, { kind: 'amount', value: 50, reason: 'Late food' });
  const sara = await loginAs(app, 'Sara');
  const paid = await post(app, sara, `/orders/${order.id}/pay`, { method: 'cash', received: 1300 });
  assert.equal(paid.status, 200);
  // A paid bill does not change any more.
  assert.equal((await post(app, usman, `/orders/${order.id}/discount`, { kind: 'amount', value: 10, reason: 'x' })).body.error.code, 'ALREADY_PAID');

  const report = (await get(app, usman, '/reports/summary')).body;
  assert.equal(report.discounts, 50);
  assert.equal(report.gross, 1350);
  assert.equal(report.sales, 1300);
});
