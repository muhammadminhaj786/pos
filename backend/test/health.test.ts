import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { buildTestApp } from './helpers.ts';

test('GET /health returns ok', async (t) => {
  const app = await buildTestApp();
  t.after(() => app.close());

  const res = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().status, 'ok');
});

test('startup fails with a clear error when MongoDB is unreachable', async () => {
  await assert.rejects(
    buildApp({
      ...env,
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      USE_MEMORY_DB: false,
      MONGODB_URI: 'mongodb://127.0.0.1:1/pos', // nothing listens on port 1
    }),
  );
});
