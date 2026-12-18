import { test } from 'node:test';
import assert from 'node:assert/strict';
import { posConfig } from '@pos/shared/config';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('udhar: limit, bill on account, pay back, ledger, cash in the day close', async (t) => {
  // Off in pos.config.ts until the payment screen offers "Udhar"; on for this test (own process).
  const was = posConfig.features.creditUdhar;
  posConfig.features.creditUdhar = true;
  t.after(() => {
    posConfig.features.creditUdhar = was;
  });

  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani');

  const customer = { name: 'Hamid', phone: '03001112233', address: 'House 4, Block B' };
  const order = (await post(app, ali, '/orders', { type: 'delivery', customer, lines: [{ menuItemId: biryani.id, quantity: 2 }] })).body;
  const noCustomer = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }] })).body;

  assert.equal((await get(app, ali, '/credit/customers')).status, 403, 'waiters do not see udhar');
  assert.equal((await post(app, sara, `/orders/${noCustomer.id}/pay`, { method: 'credit', received: 0 })).body.error.code, 'CUSTOMER_REQUIRED');

  const refused = await post(app, sara, `/orders/${order.id}/pay`, { method: 'credit', received: 0 });
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error.code, 'NO_CREDIT', 'no limit set yet');

  const customerId = order.customerId as string;
  assert.equal((await post(app, sara, `/credit/customers/${customerId}/limit`, { creditLimit: 5000 })).status, 403, 'only the manager sets limits');
  await post(app, usman, `/credit/customers/${customerId}/limit`, { creditLimit: 800 });
  assert.equal((await post(app, sara, `/orders/${order.id}/pay`, { method: 'credit', received: 0 })).body.error.code, 'CREDIT_LIMIT', 'Rs 900 bill > Rs 800 limit');
  await post(app, usman, `/credit/customers/${customerId}/limit`, { creditLimit: 1000 });

  const paid = await post(app, sara, `/orders/${order.id}/pay`, { method: 'credit', received: 0 });
  assert.equal(paid.status, 200);
  assert.deepEqual([paid.body.received, paid.body.change], [0, 0]);

  let ledger = (await get(app, sara, `/credit/customers/${customerId}`)).body;
  assert.equal(ledger.customer.balance, 900);
  assert.equal(ledger.entries[0].kind, 'sale');
  assert.equal(ledger.entries[0].orderNumber, order.number);

  assert.equal((await post(app, sara, `/credit/customers/${customerId}/payments`, { amount: 1000, method: 'cash' })).body.error.code, 'MORE_THAN_OWED');
  const back = await post(app, sara, `/credit/customers/${customerId}/payments`, { amount: 600, method: 'cash', note: 'Part payment' });
  assert.equal(back.body.customer.balance, 300);

  assert.equal((await post(app, usman, `/credit/customers/${customerId}/adjust`, { amount: -100, note: 'Cold food' })).body.customer.balance, 200);
  ledger = (await get(app, sara, `/credit/customers/${customerId}`)).body;
  assert.deepEqual(ledger.entries.map((e: { kind: string; amount: number; balanceAfter: number }) => [e.kind, e.amount, e.balanceAfter]), [
    ['adjust', -100, 200],
    ['payment', -600, 300],
    ['sale', 900, 900],
  ]);

  const accounts = (await get(app, sara, '/credit/customers')).body;
  assert.equal(accounts.totalOwed, 200);

  // The day report counts the udhar bill as a credit sale, and the 600 paid back in cash goes in the drawer.
  const day = (await get(app, usman, '/reports/day-close')).body;
  assert.equal(day.summary.byMethod.credit.amount, 900);
  assert.equal(day.udharCash, 600);
  const closed = await post(app, usman, '/reports/day-close', { openingCash: 0, countedCash: 600, closeWithOpenOrders: true });
  assert.equal(closed.body.expectedCash, 600);
  assert.equal(closed.body.difference, 0);
});
