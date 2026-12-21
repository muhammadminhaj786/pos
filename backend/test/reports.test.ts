import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('day report: sales by method and type, top items, voids, open orders', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani'); // 450

  const a = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 1, lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;
  await post(app, sara, `/orders/${a.id}/pay`, { method: 'cash', received: 1000 });
  const b = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true })).body;
  // Card is switched off in pos.config.ts (Raskoh takes Cash, Bank and Easypaisa).
  assert.equal((await post(app, sara, `/orders/${b.id}/pay`, { method: 'card', received: 450 })).body.error.code, 'FEATURE_DISABLED');
  await post(app, sara, `/orders/${b.id}/pay`, { method: 'bank', received: 450 });
  // Still eating: shows as open, not as sales.
  await post(app, ali, '/orders', { type: 'dine_in', tableNo: 2, lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true });
  // Cancelled before the kitchen had it.
  const c = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }] })).body;
  await post(app, ali, `/orders/${c.id}/void`, { reason: 'customer_left' });

  assert.equal((await get(app, ali, '/reports/summary')).status, 403);
  const r = (await get(app, usman, '/reports/summary')).body;
  assert.equal(r.orders, 2);
  assert.equal(r.sales, 1350);
  assert.equal(r.average, 675);
  assert.deepEqual(r.byMethod.cash, { count: 1, amount: 900 });
  assert.deepEqual(r.byMethod.bank, { count: 1, amount: 450 });
  assert.deepEqual(r.byMethod.card, { count: 0, amount: 0 });
  assert.equal(r.byType.dine_in.amount, 900);
  assert.equal(r.topItems[0].quantity, 3);
  assert.equal(r.voids.orders, 1);
  assert.deepEqual(r.open, { count: 1, amount: 450 });

  // Yesterday had nothing.
  const day = r.fromDate as string;
  const prev = new Date(`${day}T12:00:00Z`);
  prev.setUTCDate(prev.getUTCDate() - 1);
  const y = (await get(app, usman, `/reports/summary?date=${prev.toISOString().slice(0, 10)}`)).body;
  assert.equal(y.orders, 0);

  // A month (a span of days): same totals, and sales listed day by day.
  const m = (await get(app, usman, `/reports/summary?from=${day.slice(0, 7)}-01&to=${day}`)).body;
  assert.equal(m.sales, 1350);
  assert.deepEqual(m.byDay, [{ date: day, count: 2, amount: 1350 }]);
});

test('closing the day: expected vs counted cash, open orders warning, once per day', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const a = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;
  await post(app, sara, `/orders/${a.id}/pay`, { method: 'cash', received: 900 });
  await post(app, ali, '/orders', { type: 'dine_in', tableNo: 4, lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true });

  const status = (await get(app, sara, '/reports/day-close')).body;
  assert.equal(status.cashSales, 900);
  assert.equal(status.closed, null);

  assert.equal((await post(app, sara, '/reports/day-close', { countedCash: 900 })).status, 403);
  const blocked = await post(app, usman, '/reports/day-close', { openingCash: 2000, countedCash: 2850 });
  assert.equal(blocked.body.error.code, 'OPEN_ORDERS_LEFT');

  const closed = await post(app, usman, '/reports/day-close', { openingCash: 2000, countedCash: 2850, closeWithOpenOrders: true, note: 'Rs 50 short' });
  assert.equal(closed.status, 201);
  assert.equal(closed.body.expectedCash, 2900);
  assert.equal(closed.body.difference, -50);
  assert.equal(closed.body.openOrdersLeft, 1);
  assert.equal(closed.body.closedByName, 'Usman');

  const again = await post(app, usman, '/reports/day-close', { countedCash: 0, closeWithOpenOrders: true });
  assert.equal(again.body.error.code, 'DAY_ALREADY_CLOSED');

  const list = (await get(app, usman, '/reports/day-closes')).body;
  assert.equal(list.length, 1);
  assert.equal(list[0].summary, undefined);
  assert.ok((await get(app, usman, '/reports/day-close')).body.closed);
});
