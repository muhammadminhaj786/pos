import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('delivery needs a customer; the same phone finds the same customer next time', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const sara = await loginAs(app, 'Sara');
  const biryani = await itemNamed(app, 'Chicken Biryani');
  const lines = [{ menuItemId: biryani.id, quantity: 1 }];

  const missing = await post(app, sara, '/orders', { type: 'delivery', lines });
  assert.equal(missing.body.error.code, 'CUSTOMER_REQUIRED');

  const first = await post(app, sara, '/orders', {
    type: 'delivery',
    lines,
    customer: { name: 'Ahmed', phone: '+92 300 1234567', address: 'House 5, Street 2, Gulshan' },
  });
  assert.equal(first.status, 201);
  assert.equal(first.body.customer.phone, '03001234567');
  assert.ok(first.body.customerId);

  const found = await get(app, sara, '/customers?q=0300');
  assert.equal(found.body.length, 1);
  assert.equal(found.body[0].address, 'House 5, Street 2, Gulshan');

  // Same phone, new address: still one customer, address updated; old order keeps its snapshot.
  const second = await post(app, sara, '/orders', {
    type: 'delivery',
    lines,
    customer: { name: 'Ahmed', phone: '0300-1234567', address: 'Office, Shahrah-e-Faisal' },
  });
  assert.equal(second.body.customerId, first.body.customerId);
  assert.equal((await get(app, sara, `/customers/${first.body.customerId}`)).body.address, 'Office, Shahrah-e-Faisal');
  assert.equal((await get(app, sara, `/orders/${first.body.id}`)).body.customer.address, 'House 5, Street 2, Gulshan');

  const fixed = await post(app, sara, `/orders/${first.body.id}/customer`, {
    customer: { name: 'Ahmed Khan', phone: '03001234567', address: 'House 5, Street 2, Block 4, Gulshan' },
  });
  assert.equal(fixed.body.customer.name, 'Ahmed Khan');
  assert.equal((await get(app, sara, '/customers?q=Khan')).body.length, 1);
});
