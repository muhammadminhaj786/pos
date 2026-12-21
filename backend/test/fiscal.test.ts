import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { posConfig } from '@pos/shared/config';
import { env } from '../src/config/env.ts';
import { createAdapter, fbrStyleBody } from '../src/modules/fiscal/fiscal.adapter.ts';
import { fiscalService } from '../src/modules/fiscal/fiscal.service.ts';
import { buildTestApp, get, itemNamed, loginAs, post } from './helpers.ts';

test('createAdapter says what is missing', () => {
  const base = { NODE_ENV: 'test' as const, TAX_AUTHORITY: undefined, TAX_API_URL: undefined, TAX_API_TOKEN: undefined, TAX_POS_ID: undefined, TAX_PCT_CODE: undefined };
  assert.deepEqual(createAdapter(base), { missing: 'TAX_AUTHORITY (fbr, pra or srb)' });
  assert.deepEqual(createAdapter({ ...base, TAX_AUTHORITY: 'pra', TAX_API_URL: 'https://x.test/a' }), { missing: 'TAX_API_TOKEN, TAX_POS_ID' });
  assert.ok('missing' in createAdapter({ ...base, NODE_ENV: 'production', TAX_AUTHORITY: 'fake' }));
  assert.ok('adapter' in createAdapter({ ...base, TAX_AUTHORITY: 'fake' }));
});

test('fbrStyleBody: line discounts and taxes add up to the bill exactly', () => {
  const body = fbrStyleBody(
    {
      usin: 'u1',
      paidAt: new Date('2026-12-18T10:00:00Z'),
      method: 'card',
      subtotal: 1000,
      discount: 101,
      tax: 144,
      total: 1043,
      taxPercent: 16,
      lines: [
        { code: 'a', name: 'A', quantity: 1, amount: 333 },
        { code: 'b', name: 'B', quantity: 2, amount: 667 },
      ],
    },
    '123456',
  );
  assert.equal(body.DateTime, '2026-12-18 15:00:00');
  assert.equal(body.PaymentMode, 2);
  assert.equal(body.POSID, 123456);
  assert.equal(body.Items.reduce((a, i) => a + i.Discount, 0), 101);
  assert.equal(body.Items.reduce((a, i) => a + i.TaxCharged, 0), 144);
  assert.equal(body.Items.reduce((a, i) => a + i.TotalAmount, 0), 1043);
});

test('tax on the bill, invoice sent, failure kept and retried', async (t) => {
  // A stand-in for the tax authority: down, refusing or accepting, as the test says.
  let mode: 'down' | 'refuse' | 'ok' = 'down';
  let count = 0;
  const seen: { auth?: string; body: Record<string, unknown> }[] = [];
  const authority = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      seen.push({ auth: req.headers.authorization, body: JSON.parse(raw) });
      res.setHeader('content-type', 'application/json');
      if (mode === 'down') return res.writeHead(500).end('{}');
      if (mode === 'refuse') return res.end(JSON.stringify({ Code: '401', Response: 'Invalid POSID', InvoiceNumber: '' }));
      res.end(JSON.stringify({ Code: '100', Response: 'Fiscal Invoice Number generated successfully.', InvoiceNumber: `FBR-${String(++count).padStart(4, '0')}` }));
    });
  });
  await new Promise<void>((r) => authority.listen(0, '127.0.0.1', r));
  t.after(() => authority.close());

  posConfig.features.taxIntegration = true;
  posConfig.tax.percent = 16;
  posConfig.tax.label = 'GST 16%';
  Object.assign(env, {
    TAX_AUTHORITY: 'fbr',
    TAX_API_URL: `http://127.0.0.1:${(authority.address() as AddressInfo).port}/invoice`,
    TAX_API_TOKEN: 'test-token',
    TAX_POS_ID: '123456',
  });

  const app = await buildTestApp();
  t.after(() => app.close());
  const ali = await loginAs(app, 'Ali');
  const sara = await loginAs(app, 'Sara');
  const usman = await loginAs(app, 'Usman');
  const biryani = await itemNamed(app, 'Chicken Biryani'); // 450

  const order = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 2 }], send: true })).body;
  assert.equal(order.subtotal, 900);
  assert.equal(order.tax, 144);
  assert.equal(order.total, 1044);

  // Authority down: the bill is still paid, the invoice waits.
  const paid = await post(app, sara, `/orders/${order.id}/pay`, { method: 'cash', received: 1100 });
  assert.equal(paid.status, 200);
  assert.equal(paid.body.change, 56);
  assert.equal(paid.body.fiscal.status, 'failed');
  assert.match(paid.body.fiscal.lastError, /HTTP 500/);

  assert.equal((await get(app, sara, '/fiscal/unsent')).status, 403);
  const unsent = await get(app, usman, '/fiscal/unsent');
  assert.equal(unsent.body.length, 1);
  assert.equal(unsent.body[0].number, order.number);

  // What the authority received.
  const sent = seen.at(-1)!;
  assert.equal(sent.auth, 'Bearer test-token');
  assert.equal(sent.body.USIN, order.id);
  assert.equal(sent.body.TotalBillAmount, 1044);
  assert.equal(sent.body.TotalTaxCharged, 144);
  assert.equal(sent.body.PaymentMode, 1);

  mode = 'ok';
  const retried = await post(app, usman, `/fiscal/orders/${order.id}/retry`);
  assert.equal(retried.body.status, 'sent');
  assert.equal(retried.body.invoiceNumber, 'FBR-0001');
  assert.equal(retried.body.attempts, 2);
  assert.equal((await post(app, usman, `/fiscal/orders/${order.id}/retry`)).body.error.code, 'ALREADY_SENT');
  assert.equal((await get(app, usman, '/fiscal/unsent')).body.length, 0);

  const text = (await app.inject({ url: `/api/v1/orders/${order.id}/receipt?format=text`, headers: sara })).body;
  assert.match(text, /GST 16%/);
  assert.match(text, /FBR invoice\s+FBR-0001/);

  // A refusal is kept with the reason, and the background retry sends it later.
  mode = 'refuse';
  const second = (await post(app, ali, '/orders', { type: 'takeaway', lines: [{ menuItemId: biryani.id, quantity: 1 }], send: true })).body;
  const refused = await post(app, sara, `/orders/${second.id}/pay`, { method: 'bank', received: second.total });
  assert.match(refused.body.fiscal.lastError, /Invalid POSID/);
  mode = 'ok';
  assert.deepEqual(await fiscalService.retryDue(), { tried: 1, sent: 1 });
  const rec = await get(app, sara, `/orders/${second.id}/receipt`);
  assert.equal(rec.body.fiscalNumber, 'FBR-0002');
});
