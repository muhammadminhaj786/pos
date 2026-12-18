import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, loginAs } from './helpers.ts';

test('order flow: server computes total and change; double pay is rejected', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const headers = await loginAs(app, 'Sara');

  const items = (await app.inject({ url: '/api/v1/menu/items' })).json();
  const biryani = items.find((i: { name: { en: string } }) => i.name.en === 'Chicken Biryani');
  assert.ok(biryani, 'demo data has Chicken Biryani');
  assert.equal(biryani.name.ur, 'چکن بریانی');
  assert.equal(typeof biryani.id, 'string');
  assert.equal(biryani._id, undefined);

  const created = await app.inject({
    method: 'POST',
    headers,
    url: '/api/v1/orders',
    payload: { type: 'dine_in', tableNo: 5, lines: [{ menuItemId: biryani.id, quantity: 2 }] },
  });
  assert.equal(created.statusCode, 201);
  const order = created.json();
  assert.equal(order.total, 900);
  assert.equal(order.number, 1);

  const paid = await app.inject({
    method: 'POST',
    headers,
    url: `/api/v1/orders/${order.id}/pay`,
    payload: { method: 'cash', received: 1000 },
  });
  assert.equal(paid.statusCode, 200);
  assert.equal(paid.json().change, 100);

  const again = await app.inject({
    method: 'POST',
    headers,
    url: `/api/v1/orders/${order.id}/pay`,
    payload: { method: 'cash', received: 1000 },
  });
  assert.equal(again.json().error.code, 'ALREADY_PAID');
});

test('options: server prices Half + Raita, snapshots choices, refuses unknown or sold-out', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const headers = await loginAs(app, 'Sara');

  const items = (await app.inject({ url: '/api/v1/menu/items' })).json();
  const biryani = items.find((i: { name: { en: string } }) => i.name.en === 'Chicken Biryani');
  assert.deepEqual(biryani.optionGroups.map((g: { id: string }) => g.id), ['size', 'extra']);

  const res = await app.inject({
    method: 'POST',
    headers,
    url: '/api/v1/orders',
    payload: { type: 'dine_in', tableNo: 3, lines: [{ menuItemId: biryani.id, quantity: 2, choiceIds: ['half', 'raita'] }] },
  });
  assert.equal(res.statusCode, 201);
  const order = res.json();
  assert.equal(order.lines[0].unitPrice, 450 - 200 + 80);
  assert.equal(order.total, (450 - 200 + 80) * 2);
  assert.deepEqual(order.lines[0].choices.map((c: { id: string }) => c.id), ['half', 'raita']);

  const unknown = await app.inject({
    method: 'POST',
    headers,
    url: '/api/v1/orders',
    payload: { type: 'dine_in', tableNo: 3, lines: [{ menuItemId: biryani.id, quantity: 1, choiceIds: ['cheese'] }] },
  });
  assert.equal(unknown.json().error.code, 'UNKNOWN_CHOICE');

  const soldOut = items.find((i: { isAvailable: boolean }) => !i.isAvailable);
  const refused = await app.inject({
    method: 'POST',
    headers,
    url: '/api/v1/orders',
    payload: { type: 'dine_in', tableNo: 3, lines: [{ menuItemId: soldOut.id, quantity: 1 }] },
  });
  assert.equal(refused.json().error.code, 'ITEM_UNAVAILABLE');
});

test('invalid order body returns 400 VALIDATION', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const headers = await loginAs(app, 'Sara');
  const res = await app.inject({ method: 'POST', url: '/api/v1/orders', headers, payload: { type: 'x' } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error.code, 'VALIDATION');
});

test('staff login: right PIN ok, wrong PIN 401, PIN hash never exposed', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const headers = await loginAs(app, 'Sara');

  const staff = (await app.inject({ url: '/api/v1/staff' })).json();
  const ali = staff.find((s: { name: string }) => s.name === 'Ali');
  assert.equal(ali.pinHash, undefined);

  const ok = await app.inject({ method: 'POST', url: '/api/v1/staff/login', payload: { staffId: ali.id, pin: '1234' } });
  assert.equal(ok.statusCode, 200);
  const bad = await app.inject({ method: 'POST', url: '/api/v1/staff/login', payload: { staffId: ali.id, pin: '0000' } });
  assert.equal(bad.statusCode, 401);
});

test('orders respect pos.config.ts feature switches', async (t) => {
  const { posConfig } = await import('@pos/shared/config');
  const app = await buildTestApp();
  const headers = await loginAs(app, 'Sara');
  const saved = posConfig.features.delivery;
  t.after(async () => {
    posConfig.features.delivery = saved;
    await app.close();
  });

  const [item] = (await app.inject({ url: '/api/v1/menu/items' })).json();
  posConfig.features.delivery = false;
  const res = await app.inject({
    method: 'POST',
    headers,
    url: '/api/v1/orders',
    payload: { type: 'delivery', lines: [{ menuItemId: item.id, quantity: 1 }] },
  });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error.code, 'FEATURE_DISABLED');
});
