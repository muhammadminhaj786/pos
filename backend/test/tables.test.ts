import { test } from 'node:test';
import assert from 'node:assert/strict';
import { posConfig } from '@pos/shared/config';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('tables: free until an order opens, blue when the bill is asked, free again after payment', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  assert.equal((await get(app, {}, '/tables')).status, 401);

  let tables = (await get(app, ali, '/tables')).body;
  assert.equal(tables.length, posConfig.restaurant.tableCount);
  assert.ok(tables.every((tb: { status: string }) => tb.status === 'free'));

  const order = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 4, lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;
  tables = (await get(app, ali, '/tables')).body;
  assert.deepEqual(
    { status: tables[3].status, total: tables[3].total, orderId: tables[3].orderId, minutes: tables[3].minutes },
    { status: 'eating', total: 900, orderId: order.id, minutes: 0 },
  );

  await post(app, ali, `/orders/${order.id}/request-bill`);
  assert.equal((await get(app, ali, '/tables')).body[3].status, 'wantsBill');

  await post(app, ali, `/orders/${order.id}/pay`, { method: 'wallet', received: 900 });
  assert.equal((await get(app, ali, '/tables')).body[3].status, 'free');
});
