import type { FastifyInstance } from 'fastify';
import { env } from '../src/config/env.ts';
import { buildApp } from '../src/app.ts';
import { staffService } from '../src/modules/staff/staff.service.ts';

/** Real Fastify app on a throwaway in-memory MongoDB (seeded with demo data). */
export const buildTestApp = () => {
  staffService.resetLocks();
  return buildApp({ ...env, NODE_ENV: 'test', LOG_LEVEL: 'silent', USE_MEMORY_DB: true });
};

/** Demo PINs from src/db/demo-data.ts. */
export const DEMO_PINS = { Ali: '1234', Sara: '2222', Usman: '9999', Kitchen: '5555' } as const;
export type DemoName = keyof typeof DEMO_PINS;

export async function staffId(app: FastifyInstance, name: DemoName): Promise<string> {
  const staff = (await app.inject({ url: '/api/v1/staff' })).json() as { id: string; name: string }[];
  return staff.find((s) => s.name === name)!.id;
}

/** Logs in a demo staff member and returns headers for app.inject(). */
export async function loginAs(app: FastifyInstance, name: DemoName) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/staff/login',
    payload: { staffId: await staffId(app, name), pin: DEMO_PINS[name] },
  });
  if (res.statusCode !== 200) throw new Error(`login ${name} failed: ${res.body}`);
  return { authorization: `Bearer ${res.json().token}` };
}

/** Menu item by English name. */
export async function itemNamed(app: FastifyInstance, en: string) {
  const items = (await app.inject({ url: '/api/v1/menu/items' })).json() as { id: string; name: { en: string } }[];
  const item = items.find((i) => i.name.en === en);
  if (!item) throw new Error(`no menu item ${en}`);
  return item as { id: string; name: { en: string }; price: number; isAvailable: boolean } & Record<string, unknown>;
}

type Headers = Record<string, string>;

/** POST/GET shortcuts that return { status, body }. */
export async function post(app: FastifyInstance, headers: Headers, url: string, payload: unknown = {}) {
  const res = await app.inject({ method: 'POST', url: `/api/v1${url}`, headers, payload: payload as Record<string, unknown> });
  return { status: res.statusCode, body: res.json() };
}
export async function get(app: FastifyInstance, headers: Headers, url: string) {
  const res = await app.inject({ url: `/api/v1${url}`, headers });
  return { status: res.statusCode, body: res.json() };
}
