import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, itemNamed, loginAs } from './helpers.ts';

test('Idempotency-Key: a resend gets the first answer instead of doing it twice', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const send = (headers: Record<string, string>, key: string, url: string, payload: Record<string, unknown> = {}) =>
    app.inject({ method: 'POST', url: `/api/v1${url}`, headers: { ...headers, 'idempotency-key': key }, payload });

  const newOrder = { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true };
  const first = await send(ali, 'order-key-0001', '/orders', newOrder);
  const again = await send(ali, 'order-key-0001', '/orders', newOrder);
  assert.equal(first.statusCode, 201);
  assert.equal(again.statusCode, 201);
  assert.equal(again.headers['idempotent-replayed'], 'true');
  assert.equal(again.json().id, first.json().id);
  assert.equal(again.json().number, first.json().number);

  // Another staff member's keys are their own.
  const saraOrder = await send(sara, 'order-key-0001', '/orders', newOrder);
  assert.notEqual(saraOrder.json().id, first.json().id);

  // Paying twice with the same key: the second press gets the receipt of the first, not "already paid".
  const id = first.json().id;
  const total = first.json().total;
  const pay = await send(sara, 'pay-key-00001', `/orders/${id}/pay`, { method: 'cash', received: total });
  const payAgain = await send(sara, 'pay-key-00001', `/orders/${id}/pay`, { method: 'cash', received: total });
  assert.equal(pay.statusCode, 200);
  assert.deepEqual(payAgain.json(), pay.json());
  // Without the key it is a new request, and the order is already paid.
  const plain = await app.inject({ method: 'POST', url: `/api/v1/orders/${id}/pay`, headers: sara, payload: { method: 'cash', received: total } });
  assert.equal(plain.json().error.code, 'ALREADY_PAID');

  // Errors are kept too, so a resend cannot turn a refusal into a success.
  const refused = await send(ali, 'refused-key-01', `/orders/${id}/pay`, { method: 'cash', received: total });
  assert.equal(refused.json().error.code, 'ALREADY_PAID');
  const refusedAgain = await send(ali, 'refused-key-01', `/orders/${id}/pay`, { method: 'cash', received: total });
  assert.equal(refusedAgain.headers['idempotent-replayed'], 'true');
  assert.equal(refusedAgain.json().error.code, 'ALREADY_PAID');

  assert.equal((await send(ali, 'order-key-0001', `/orders/${id}/request-bill`)).json().error.code, 'KEY_REUSED');
  assert.equal((await send(ali, 'bad key!', '/orders', newOrder)).json().error.code, 'BAD_IDEMPOTENCY_KEY');
});
