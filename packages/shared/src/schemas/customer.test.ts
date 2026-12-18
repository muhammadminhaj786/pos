import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, phoneSchema } from './customer.ts';

test('phone numbers in different writing are the same customer', () => {
  for (const raw of ['0300-1234567', '+92 300 1234567', '923001234567', '0092 300 1234567']) {
    assert.equal(normalizePhone(raw), '03001234567', raw);
  }
  assert.equal(phoneSchema.safeParse('12').success, false);
});
