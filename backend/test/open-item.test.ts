import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post, staffId } from './helpers.ts';

test('open item: typed name and price, needs a manager, on the bill and in the report', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const usman = await loginAs(app, 'Usman');
  const naan = await itemNamed(app, 'Naan');

  const order = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: naan.id, quantity: 2 }] })).body;
  const extra = { name: 'Extra gravy', price: 150, quantity: 2 };

  assert.equal((await post(app, ali, `/orders/${order.id}/open-item`, extra)).body.error.code, 'MANAGER_PIN_REQUIRED');
  assert.equal((await post(app, ali, `/orders/${order.id}/open-item`, { ...extra, managerId: await staffId(app, 'Usman'), managerPin: '0000' })).body.error.code, 'WRONG_MANAGER_PIN');

  const withPin = await post(app, ali, `/orders/${order.id}/open-item`, { ...extra, send: true, managerId: await staffId(app, 'Usman'), managerPin: '9999' });
  assert.equal(withPin.status, 200);
  assert.equal(withPin.body.total, 80 + 300);
  const line = withPin.body.lines.at(-1);
  assert.equal(line.name.en, 'Extra gravy');
  assert.equal(line.menuItemId, undefined);
  assert.equal(line.status, 'sent');

  // The manager adds one without a PIN.
  assert.equal((await post(app, usman, `/orders/${order.id}/open-item`, { name: 'Packing', price: 50 })).body.total, 430);

  await post(app, sara, `/orders/${order.id}/pay`, { method: 'cash', received: 500 });
  const report = (await get(app, usman, '/reports/summary')).body;
  assert.ok(report.topItems.some((i: { name: { en: string }; amount: number }) => i.name.en === 'Extra gravy' && i.amount === 300));
});
