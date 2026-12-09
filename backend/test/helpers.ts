import { env } from '../src/config/env.ts';
import { buildApp } from '../src/app.ts';

/** Real Fastify app on a throwaway in-memory MongoDB (seeded with demo data). */
export const buildTestApp = () =>
  buildApp({ ...env, NODE_ENV: 'test', LOG_LEVEL: 'silent', USE_MEMORY_DB: true });
