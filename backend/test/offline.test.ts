import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, itemNamed, loginAs } from './helpers.ts';

test('offline mode: an order saved on a tablet is made once, keeps its time, and a round is added once', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const post = (headers: Record<string, string>, url: string, payload: Record<string, unknown>) =>
    app.inject({ method: 'POST', url: `/api/v1${url}`, headers, payload });

  const takenAt = new Date(Date.now() - 20 * 60_000).toISOString();
  const saved = { type: 'dine_in', tableNo: 9, lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true, offlineRef: 'off-ref-0001', takenAt };
  const first = await post(ali, '/orders', saved);
  assert.equal(first.statusCode, 201);
  assert.equal(new Date(first.json().createdAt).toISOString(), takenAt);

  // Sent again (even by someone else after a change of shift): the same order, not a second one.
  const again = await post(sara, '/orders', saved);
  assert.equal(again.json().id, first.json().id);
  const open = (await app.inject({ url: '/api/v1/orders?active=true&type=dine_in&tableNo=9', headers: ali })).json();
  assert.equal(open.length, 1);

  // A second round saved offline is added once.
  const round = { lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true, offlineRef: 'off-ref-0002' };
  const added = await post(ali, `/orders/${first.json().id}/lines`, round);
  const addedAgain = await post(sara, `/orders/${first.json().id}/lines`, round);
  assert.equal(added.json().lines.length, 2);
  assert.equal(addedAgain.json().lines.length, 2);
  assert.equal(addedAgain.json().total, added.json().total);

  // A time far in the past is ignored (the order gets the time it reached the server).
  const old = await post(ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], offlineRef: 'off-ref-0003', takenAt: '2020-01-01T00:00:00.000Z' });
  assert.equal(old.statusCode, 201);
  assert.ok(new Date(old.json().createdAt).getTime() > Date.now() - 60_000);

  // Two copies arriving at the same moment still make one order.
  const twin = { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], offlineRef: 'off-ref-0004' };
  const [a, b] = await Promise.all([post(ali, '/orders', twin), post(sara, '/orders', twin)]);
  assert.equal(a.json().id, b.json().id);

  // A bad id is refused.
  const bad = await post(ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], offlineRef: 'x y' });
  assert.equal(bad.statusCode, 400);
});
