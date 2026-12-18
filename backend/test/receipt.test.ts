import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('receipt: JSON for the print page, text and ESC/POS for printers, kitchen ticket per round', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const order = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 6, lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;

  const before = await get(app, ali, `/orders/${order.id}/receipt`);
  assert.equal(before.body.payment, null);
  assert.equal(before.body.where, 'Table 6');
  assert.equal(before.body.total, 900);

  await post(app, ali, `/orders/${order.id}/lines`, { lines: [{ menuItemId: biryani.id, quantity: 1, note: 'no onion' }], send: true });
  const kot = await app.inject({ method: 'GET', url: `/api/v1/orders/${order.id}/kitchen-ticket`, headers: ali });
  assert.match(kot.headers['content-type'] as string, /text\/plain/);
  assert.match(kot.body, /1 x Chicken Biryani/);
  assert.match(kot.body, /!! no onion/);
  assert.doesNotMatch(kot.body, /2 x Chicken Biryani/, 'only the last round');

  await post(app, sara, `/orders/${order.id}/pay`, { method: 'cash', received: 1500 });
  const text = await app.inject({ method: 'GET', url: `/api/v1/orders/${order.id}/receipt?format=text`, headers: sara });
  assert.match(text.body, /TOTAL\s+Rs 1,350/);
  assert.match(text.body, /Change\s+Rs 150/);

  const bytes = await app.inject({ method: 'GET', url: `/api/v1/orders/${order.id}/receipt?format=escpos`, headers: sara });
  assert.equal(bytes.headers['content-type'], 'application/octet-stream');
  assert.equal(bytes.rawPayload[0], 0x1b);

  assert.equal((await app.inject({ method: 'GET', url: `/api/v1/orders/${order.id}/receipt` })).statusCode, 401);
});
