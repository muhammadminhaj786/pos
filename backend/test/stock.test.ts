import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post, staffId } from './helpers.ts';

test('stock: taken when ordered, refused when short, given back on remove and cancel', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');
  const kitchen = await loginAs(app, 'Kitchen');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const stock = async () => (await get(app, ali, '/menu/items')).body.find((i: { id: string }) => i.id === biryani.id).stock;

  assert.equal(await stock(), null, 'not counted until someone sets a number');
  assert.equal((await post(app, ali, `/menu/items/${biryani.id}/stock`, { set: 5 })).status, 403, 'waiters cannot change stock');
  assert.equal((await post(app, kitchen, `/menu/items/${biryani.id}/stock`, { set: 3 })).body.stock, 3);
  assert.equal((await post(app, usman, `/menu/items/${biryani.id}/stock`, { add: 2 })).body.stock, 5);

  const a = await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 2 }, { menuItemId: biryani.id, quantity: 1 }] });
  assert.equal(a.status, 201);
  assert.equal(await stock(), 2);

  const short = await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 3 }] });
  assert.equal(short.status, 409);
  assert.equal(short.body.error.code, 'OUT_OF_STOCK');
  assert.equal(await stock(), 2, 'a refused order takes nothing');

  // Remove an unsent line → back on the shelf.
  const lineId = a.body.lines[1].id;
  await post(app, ali, `/orders/${a.body.id}/lines/${lineId}/remove`, {});
  assert.equal(await stock(), 3);

  // Send, then cancel the whole order (manager PIN) → all given back.
  await post(app, ali, `/orders/${a.body.id}/send`);
  const voided = await post(app, ali, `/orders/${a.body.id}/void`, { reason: 'Customer left', managerId: await staffId(app, 'Usman'), managerPin: '9999' });
  assert.equal(voided.status, 200);
  assert.equal(await stock(), 5);

  // Selling the last plates leaves 0 = sold out; cannot go below zero by hand either.
  await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 5 }] });
  assert.equal(await stock(), 0);
  assert.equal((await post(app, usman, `/menu/items/${biryani.id}/stock`, { add: -1 })).status, 409);
  assert.equal((await post(app, usman, `/menu/items/${biryani.id}/stock`, { set: null })).body.stock, null, 'stop counting');
});
