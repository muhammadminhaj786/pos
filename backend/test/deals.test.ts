import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('deals: one price, dishes listed for the kitchen and the bill, stock taken from each dish', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');
  const kitchen = await loginAs(app, 'Kitchen');
  const deal = await itemNamed(app, 'Biryani Deal for 2');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const drink = await itemNamed(app, 'Soft Drink');

  assert.deepEqual(
    (deal.dealItems as { name: { en: string }; quantity: number }[]).map((d) => [d.name.en, d.quantity]),
    [['Chicken Biryani', 2], ['Soft Drink', 2]],
  );

  // A deal inside a deal, and deleting a dish that is in a deal, are refused.
  const nested = await app.inject({ method: 'PATCH', url: `/api/v1/menu/items/${biryani.id}`, headers: usman, payload: { dealItems: [{ menuItemId: drink.id, quantity: 1 }] } });
  assert.equal(nested.json().error.code, 'BAD_DEAL');
  const del = await app.inject({ method: 'DELETE', url: `/api/v1/menu/items/${biryani.id}`, headers: usman });
  assert.equal(del.json().error.code, 'IN_A_DEAL');

  // Stock: 3 biryani left; one deal uses 2, a second deal would need 2 more.
  await post(app, usman, `/menu/items/${biryani.id}/stock`, { set: 3 });
  const order = await post(app, ali, '/orders', { type: 'dine_in', tableNo: 9, lines: [{ menuItemId: deal.id, quantity: 1 }], send: true });
  assert.equal(order.status, 201);
  assert.equal(order.body.total, 1000);
  assert.equal((await post(app, ali, `/orders/${order.body.id}/lines`, { lines: [{ menuItemId: deal.id, quantity: 1 }] })).body.error.code, 'OUT_OF_STOCK');
  const left = (await get(app, ali, '/menu/items')).body.find((i: { id: string }) => i.id === biryani.id);
  assert.equal(left.stock, 1);

  const tickets = (await get(app, kitchen, '/kitchen/tickets')).body.cooking;
  const line = tickets.find((x: { orderId: string }) => x.orderId === order.body.id).lines[0];
  assert.deepEqual(line.dealItems.map((d: { quantity: number }) => d.quantity), [2, 2]);

  const kot = await app.inject({ method: 'GET', url: `/api/v1/orders/${order.body.id}/kitchen-ticket`, headers: ali });
  assert.match(kot.body, /- 2 x Chicken Biryani/);
});
