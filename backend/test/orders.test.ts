import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp } from './helpers.ts';

test('order flow: server computes total and change; double pay is rejected', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());

  const items = (await app.inject({ url: '/api/v1/menu/items' })).json();
  const biryani = items.find((i: { name: { en: string } }) => i.name.en === 'Chicken Biryani');
  assert.ok(biryani, 'demo data has Chicken Biryani');
  assert.equal(biryani.name.ur, 'چکن بریانی');
  assert.equal(typeof biryani.id, 'string');
  assert.equal(biryani._id, undefined);

  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/orders',
    payload: { type: 'dine_in', tableNo: 5, lines: [{ menuItemId: biryani.id, quantity: 2 }] },
  });
  assert.equal(created.statusCode, 201);
  const order = created.json();
  assert.equal(order.total, 900);
  assert.equal(order.number, 1);

  const paid = await app.inject({
    method: 'POST',
    url: `/api/v1/orders/${order.id}/pay`,
    payload: { method: 'cash', received: 1000 },
  });
  assert.equal(paid.statusCode, 200);
  assert.equal(paid.json().change, 100);

  const again = await app.inject({
    method: 'POST',
    url: `/api/v1/orders/${order.id}/pay`,
    payload: { method: 'cash', received: 1000 },
  });
  assert.equal(again.json().error.code, 'ALREADY_PAID');
});

test('invalid order body returns 400 VALIDATION', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const res = await app.inject({ method: 'POST', url: '/api/v1/orders', payload: { type: 'x' } });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error.code, 'VALIDATION');
});

test('staff login: right PIN ok, wrong PIN 401, PIN hash never exposed', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());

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
  const saved = posConfig.features.delivery;
  t.after(async () => {
    posConfig.features.delivery = saved;
    await app.close();
  });

  const [item] = (await app.inject({ url: '/api/v1/menu/items' })).json();
  posConfig.features.delivery = false;
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/orders',
    payload: { type: 'delivery', lines: [{ menuItemId: item.id, quantity: 1 }] },
  });
  assert.equal(res.statusCode, 400);
  assert.equal(res.json().error.code, 'FEATURE_DISABLED');
});
