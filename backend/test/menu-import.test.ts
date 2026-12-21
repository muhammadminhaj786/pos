import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('menu photo import: adds dishes, makes groups from headings, updates prices; manager only', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');
  const anon = {};

  const cats = (await get(app, usman, '/menu/categories')).body as { id: string; name: { en: string } }[];
  const sweet = cats.find((c) => c.name.en === 'Sweet')!;
  const zarda = await itemNamed(app, 'Zarda');

  const body = {
    newCategories: [
      { key: 'shakes', name: { en: 'Shakes' } },
      { key: 'unused', name: { en: 'Nothing goes here' } },
    ],
    add: [
      { name: { en: 'Shahi Kheer', ur: 'شاہی کھیر' }, price: 260, categoryId: sweet.id },
      { name: { en: 'Mango Shake' }, price: 350, categoryKey: 'shakes' },
    ],
    updatePrices: [{ id: zarda.id, price: 320 }],
  };

  assert.equal((await post(app, anon, '/menu/import', body)).status, 401);
  assert.equal((await post(app, ali, '/menu/import', body)).status, 403);
  assert.equal((await post(app, usman, '/menu/import', { add: [], updatePrices: [] })).status, 400);
  // A dish must have exactly one group.
  assert.equal((await post(app, usman, '/menu/import', { add: [{ name: { en: 'X' }, price: 10 }] })).status, 400);
  // A missing group key changes nothing.
  const bad = await post(app, usman, '/menu/import', { ...body, add: [...body.add, { name: { en: 'Lost' }, price: 99, categoryKey: 'nope' }] });
  assert.equal(bad.status, 400);
  assert.equal((await itemNamed(app, 'Zarda')).price, 300);

  const res = await post(app, usman, '/menu/import', body);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { added: 2, updated: 1, categoriesAdded: 1 });

  assert.equal((await itemNamed(app, 'Zarda')).price, 320);
  const kheer = await itemNamed(app, 'Shahi Kheer');
  assert.equal(kheer.price, 260);
  assert.equal(kheer.categoryId, sweet.id);
  assert.equal(kheer.isAvailable, true);

  const after = (await get(app, usman, '/menu/categories')).body as { id: string; name: { en: string }; sortOrder: number }[];
  const shakes = after.find((c) => c.name.en === 'Shakes')!;
  assert.ok(shakes);
  assert.ok(!after.some((c) => c.name.en === 'Nothing goes here'));
  assert.equal(shakes.sortOrder, Math.max(...after.map((c) => c.sortOrder)));
  assert.equal((await itemNamed(app, 'Mango Shake')).categoryId, shakes.id);

  // New dishes can be ordered straight away.
  const order = await post(app, ali, '/orders', { type: 'dine_in', tableNo: 4, lines: [{ menuItemId: kheer.id, quantity: 1 }] });
  assert.equal(order.status, 201, JSON.stringify(order.body));
});
