import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, loginAs, post, staffId } from './helpers.ts';
import type { FastifyInstance } from 'fastify';

async function patch(app: FastifyInstance, headers: Record<string, string>, url: string, payload: unknown) {
  const res = await app.inject({ method: 'PATCH', url: `/api/v1${url}`, headers, payload: payload as Record<string, unknown> });
  return { status: res.statusCode, body: res.json() };
}
async function del(app: FastifyInstance, headers: Record<string, string>, url: string) {
  const res = await app.inject({ method: 'DELETE', url: `/api/v1${url}`, headers });
  return { status: res.statusCode, body: res.json() };
}

test('menu editing: manager only; prices and options validated; non-empty category protected', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');

  const cat = { name: { en: 'Sweets', ur: 'میٹھا' }, color: '#B45309', icon: '🍮' };
  assert.equal((await post(app, ali, '/menu/categories', cat)).status, 403);
  const created = await post(app, usman, '/menu/categories', cat);
  assert.equal(created.status, 201);

  const item = {
    categoryId: created.body.id,
    name: { en: 'Kheer', ur: 'کھیر' },
    price: 180,
    emoji: '🍮',
    optionGroups: [{ id: 'size', name: { en: 'Size' }, kind: 'one', choices: [{ id: 'cup', name: { en: 'Cup' }, priceDelta: 0 }, { id: 'bowl', name: { en: 'Bowl' }, priceDelta: 120 }] }],
  };
  assert.equal((await post(app, usman, '/menu/items', { ...item, price: 10.5 })).status, 400);
  const badChoices = { ...item, optionGroups: [{ ...item.optionGroups[0], choices: [item.optionGroups[0]!.choices[0], item.optionGroups[0]!.choices[0]] }] };
  assert.equal((await post(app, usman, '/menu/items', badChoices)).status, 400);

  const kheer = await post(app, usman, '/menu/items', item);
  assert.equal(kheer.status, 201);
  assert.equal(kheer.body.isAvailable, true);

  const repriced = await patch(app, usman, `/menu/items/${kheer.body.id}`, { price: 200 });
  assert.equal(repriced.body.price, 200);

  // The cashier or kitchen can mark it finished, a waiter cannot.
  assert.equal((await post(app, ali, `/menu/items/${kheer.body.id}/availability`, { isAvailable: false })).status, 403);
  const kitchen = await loginAs(app, 'Kitchen');
  assert.equal((await post(app, kitchen, `/menu/items/${kheer.body.id}/availability`, { isAvailable: false })).body.isAvailable, false);

  assert.equal((await del(app, usman, `/menu/categories/${created.body.id}`)).body.error.code, 'CATEGORY_NOT_EMPTY');
  assert.equal((await del(app, usman, `/menu/items/${kheer.body.id}`)).status, 200);
  assert.equal((await del(app, usman, `/menu/categories/${created.body.id}`)).status, 200);
});

test('staff editing: add with PIN, change PIN, keep one manager', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const usman = await loginAs(app, 'Usman');
  const sara = await loginAs(app, 'Sara');

  assert.equal((await get(app, sara, '/staff/all')).status, 403);

  const added = await post(app, usman, '/staff', { name: 'Bilal', role: 'waiter', pin: '4321' });
  assert.equal(added.status, 201);
  assert.equal(added.body.pinHash, undefined);
  assert.equal((await post(app, {}, '/staff/login', { staffId: added.body.id, pin: '4321' })).status, 200);

  await patch(app, usman, `/staff/${added.body.id}`, { pin: '8888' });
  assert.equal((await post(app, {}, '/staff/login', { staffId: added.body.id, pin: '4321' })).status, 401);
  assert.equal((await post(app, {}, '/staff/login', { staffId: added.body.id, pin: '8888' })).status, 200);

  // Left the job: hidden from the login screen.
  await patch(app, usman, `/staff/${added.body.id}`, { isActive: false });
  const tiles = (await get(app, {}, '/staff')).body as { name: string }[];
  assert.ok(!tiles.some((s) => s.name === 'Bilal'));
  assert.equal((await post(app, {}, '/staff/login', { staffId: added.body.id, pin: '8888' })).status, 401);

  const usmanId = await staffId(app, 'Usman');
  const last = await patch(app, usman, `/staff/${usmanId}`, { role: 'cashier' });
  assert.equal(last.body.error.code, 'LAST_MANAGER');
});
