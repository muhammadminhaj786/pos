import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, verifySessionToken } from '../src/lib/session.ts';
import { buildTestApp, itemNamed, loginAs, staffId } from './helpers.ts';

test('session token: round trip, tampering and expiry are rejected', () => {
  const secret = 'x'.repeat(40);
  const staff = { id: 'a'.repeat(24), name: 'Ali', role: 'waiter' as const };
  const { token } = createSessionToken(staff, secret, 1, 1_000);
  assert.deepEqual(verifySessionToken(token, secret, 2_000), staff);
  assert.equal(verifySessionToken(token, 'y'.repeat(40), 2_000), null);
  assert.equal(verifySessionToken(token.replace(/.$/, 'A') === token ? token.replace(/.$/, 'B') : token.replace(/.$/, 'A'), secret, 2_000), null);
  assert.equal(verifySessionToken(token, secret, 1_000 + 3_600_001), null);
  assert.equal(verifySessionToken(undefined, secret), null);
});

test('orders need a login; the order records who took it', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const chai = await itemNamed(app, 'Chai');
  const payload = { type: 'takeaway', lines: [{ menuItemId: chai.id, quantity: 1 }] };

  const anon = await app.inject({ method: 'POST', url: '/api/v1/orders', payload });
  assert.equal(anon.statusCode, 401);
  assert.equal(anon.json().error.code, 'NOT_LOGGED_IN');

  const forged = await app.inject({ method: 'POST', url: '/api/v1/orders', payload, headers: { authorization: 'Bearer abc.def' } });
  assert.equal(forged.statusCode, 401);

  const headers = await loginAs(app, 'Ali');
  const me = (await app.inject({ url: '/api/v1/staff/me', headers })).json();
  assert.equal(me.name, 'Ali');
  assert.equal(me.role, 'waiter');

  const ok = await app.inject({ method: 'POST', url: '/api/v1/orders', payload, headers });
  assert.equal(ok.statusCode, 201);
  assert.equal(ok.json().staffId, me.id);
});

test('five wrong PINs lock that person for a few minutes', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());
  const id = await staffId(app, 'Ali');
  for (let i = 0; i < 5; i++) {
    const bad = await app.inject({ method: 'POST', url: '/api/v1/staff/login', payload: { staffId: id, pin: '0000' } });
    assert.equal(bad.statusCode, 401);
  }
  const locked = await app.inject({ method: 'POST', url: '/api/v1/staff/login', payload: { staffId: id, pin: '1234' } });
  assert.equal(locked.statusCode, 429);
  assert.equal(locked.json().error.code, 'TOO_MANY_TRIES');
  // Other staff are not affected.
  await loginAs(app, 'Sara');
});
