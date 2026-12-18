import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post, staffId } from './helpers.ts';

type Line = { id: string; status: string; quantity: number; unitPrice: number; voidedBy?: string };

test('table order: send, second round, one open order per table, request bill, pay frees the table', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const first = await post(app, ali, '/orders', { type: 'dine_in', tableNo: 7, lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true });
  assert.equal(first.status, 201);
  assert.equal(first.body.status, 'sent');
  assert.equal(first.body.lines[0].status, 'sent');
  const id = first.body.id;

  // A second tablet cannot start another order on table 7.
  const clash = await post(app, ali, '/orders', { type: 'dine_in', tableNo: 7, lines: [{ menuItemId: biryani.id, quantity: 1 }] });
  assert.equal(clash.status, 409);
  assert.equal(clash.body.error.code, 'TABLE_HAS_ORDER');

  // Second round: added as new, then sent.
  const more = await post(app, ali, `/orders/${id}/lines`, { lines: [{ menuItemId: biryani.id, quantity: 2 }] });
  assert.equal(more.body.status, 'open');
  assert.equal(more.body.total, 450 * 3);
  const sent = await post(app, ali, `/orders/${id}/send`);
  assert.deepEqual(sent.body.lines.map((l: Line) => l.status), ['sent', 'sent']);
  assert.equal((await post(app, ali, `/orders/${id}/send`)).body.error.code, 'NOTHING_TO_SEND');

  const active = await get(app, ali, '/orders?active=true&tableNo=7');
  assert.equal(active.body.length, 1);
  assert.equal(active.body[0].tableLock, undefined, 'table lock stays inside the server');

  const bill = await post(app, ali, `/orders/${id}/request-bill`);
  assert.ok(bill.body.billRequestedAt);

  const sara = await loginAs(app, 'Sara');
  const paid = await post(app, sara, `/orders/${id}/pay`, { method: 'cash', received: 1500 });
  assert.equal(paid.body.change, 150);
  assert.equal((await post(app, ali, `/orders/${id}/lines`, { lines: [{ menuItemId: biryani.id, quantity: 1 }] })).body.error.code, 'ALREADY_PAID');

  // Table 7 is free again.
  const next = await post(app, ali, '/orders', { type: 'dine_in', tableNo: 7, lines: [{ menuItemId: biryani.id, quantity: 1 }] });
  assert.equal(next.status, 201);
});

test('removing food: unsent goes quietly, sent needs a manager PIN and stays on record', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const usmanId = await staffId(app, 'Usman');

  const order = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }] })).body;
  const withSecond = (await post(app, ali, `/orders/${order.id}/lines`, { lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true })).body;
  const [unsent, sentLine] = withSecond.lines as Line[];

  const quiet = await post(app, ali, `/orders/${order.id}/lines/${unsent!.id}/remove`);
  assert.equal(quiet.status, 200);
  assert.equal(quiet.body.lines.length, 1);

  const noPin = await post(app, ali, `/orders/${order.id}/lines/${sentLine!.id}/remove`);
  assert.equal(noPin.status, 403);
  assert.equal(noPin.body.error.code, 'MANAGER_PIN_REQUIRED');

  const wrong = await post(app, ali, `/orders/${order.id}/lines/${sentLine!.id}/remove`, { managerId: usmanId, managerPin: '0000' });
  assert.equal(wrong.body.error.code, 'WRONG_MANAGER_PIN');

  const aliId = await staffId(app, 'Ali');
  const notManager = await post(app, ali, `/orders/${order.id}/lines/${sentLine!.id}/remove`, { managerId: aliId, managerPin: '1234' });
  assert.equal(notManager.body.error.code, 'NOT_A_MANAGER');

  const ok = await post(app, ali, `/orders/${order.id}/lines/${sentLine!.id}/remove`, { managerId: usmanId, managerPin: '9999', reason: 'Guest changed mind' });
  assert.equal(ok.status, 200);
  const line = ok.body.lines[0] as Line;
  assert.equal(line.status, 'void');
  assert.equal(line.voidedBy, usmanId);
  assert.equal(ok.body.total, 0);

  // Nothing left to charge.
  const pay = await post(app, ali, `/orders/${order.id}/pay`, { method: 'cash', received: 0 });
  assert.equal(pay.body.error.code, 'EMPTY_ORDER');
});

test('void whole order: manager needed once food is sent; a logged-in manager approves themselves', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const draft = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 2, lines: [{ menuItemId: biryani.id, quantity: 1 }] })).body;
  const cancelled = await post(app, ali, `/orders/${draft.id}/void`, { reason: 'Wrong table' });
  assert.equal(cancelled.body.status, 'void');

  const sent = (await post(app, ali, '/orders', { type: 'dine_in', tableNo: 2, lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true })).body;
  assert.equal((await post(app, ali, `/orders/${sent.id}/void`, { reason: 'Left' })).body.error.code, 'MANAGER_PIN_REQUIRED');
  const byManager = await post(app, usman, `/orders/${sent.id}/void`, { reason: 'Guests left' });
  assert.equal(byManager.body.status, 'void');
  assert.equal(byManager.body.voidReason, 'Guests left');
  assert.equal((await post(app, ali, `/orders/${sent.id}/pay`, { method: 'cash', received: 1000 })).body.error.code, 'ORDER_VOID');
});
