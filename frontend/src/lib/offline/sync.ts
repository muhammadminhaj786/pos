import { env } from '@/lib/env';
import { getSessionToken } from '@/lib/session';
import { network } from './network';
import { outbox, type OutboxEntry } from './outbox';

/**
 * Offline mode: sends the orders saved on this tablet to the server, oldest first, one at a time.
 *
 * - Every saved order carries its `ref`. The server keeps it on the order and answers a resend
 *   with the same order, so a lost answer or a second tablet tab never makes a double order.
 * - No connection: stop and keep the rest for the next try.
 * - Logged out (session ran out while offline): stop until someone logs in. Nothing is lost.
 * - Table already has an order (another tablet opened it meanwhile): the food is added to that order.
 * - The open order was paid or cancelled meanwhile: the food becomes a new order.
 * - Any other refusal (e.g. a dish was removed from the menu): marked "failed" with the reason,
 *   so a manager can sort it out. Nothing is retried forever.
 */
export type SyncResult = { sent: number; failed: number; stoppedBy: 'offline' | 'login' | null };

/** The parts of the server's order that sync needs. */
type ServerOrder = { id: string; number: number };

type Answer = { ok: true; order: ServerOrder } | { ok: false; status: number; code: string; message: string } | { ok: false; status: 0; code: 'NETWORK'; message: string };

const lineInput = (e: OutboxEntry) => e.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, choiceIds: l.choiceIds }));

async function post(path: string, body: unknown): Promise<Answer> {
  const token = getSessionToken();
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        // No Idempotency-Key: the order's offlineRef already makes a resend safe, and a saved
        // refusal (e.g. a dish that was sold out) must not be replayed after a manager fixes it.
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
    network.markReachable();
    if (res.ok) return { ok: true, order: (await res.json()) as ServerOrder };
    const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    return { ok: false, status: res.status, code: data?.error?.code ?? 'UNKNOWN', message: data?.error?.message ?? res.statusText };
  } catch {
    network.markUnreachable();
    return { ok: false, status: 0, code: 'NETWORK', message: 'Cannot reach server' };
  }
}

async function getJson<T>(path: string): Promise<T | null> {
  const token = getSessionToken();
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1${path}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
      signal: AbortSignal.timeout(20_000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const createBody = (e: OutboxEntry) => ({
  ...e.target,
  lines: lineInput(e),
  send: true,
  offlineRef: e.ref,
  takenAt: e.takenAt,
  ...(e.customer ? { customer: e.customer } : {}),
});
const addBody = (e: OutboxEntry) => ({ lines: lineInput(e), send: true, offlineRef: e.ref });

/** One saved order. Returns the server's answer after the fallbacks above. */
async function sendOne(e: OutboxEntry): Promise<Answer> {
  if (e.orderId) {
    const added = await post(`/orders/${e.orderId}/lines`, addBody(e));
    // Paid, cancelled or gone meanwhile: the food becomes its own order.
    if (!added.ok && (added.code === 'ALREADY_PAID' || added.code === 'ORDER_VOID' || added.status === 404)) {
      return sendNew(e);
    }
    return added;
  }
  return sendNew(e);
}

async function sendNew(e: OutboxEntry): Promise<Answer> {
  const created = await post('/orders', createBody(e));
  if (created.ok || created.code !== 'TABLE_HAS_ORDER' || e.target.type !== 'dine_in') return created;
  // Another tablet opened this table while we were offline: add the food to that order.
  const open = await getJson<ServerOrder[]>(`/orders?active=true&type=dine_in&tableNo=${e.target.tableNo}`);
  const order = open?.[0];
  if (!order) return created;
  return post(`/orders/${order.id}/lines`, addBody(e));
}

let running: Promise<SyncResult> | null = null;

/** Sends everything waiting. Safe to call often: a second call while one runs waits for it. */
export function syncOutbox(): Promise<SyncResult> {
  return (
    running ??
    (running = run().finally(() => {
      running = null;
    }))
  );
}

async function run(): Promise<SyncResult> {
  const result: SyncResult = { sent: 0, failed: 0, stoppedBy: null };
  for (const entry of outbox.list().filter((e) => e.state === 'pending')) {
    if (!getSessionToken()) {
      result.stoppedBy = 'login';
      break;
    }
    const answer = await sendOne(entry);
    if (answer.ok) {
      outbox.update(entry.ref, {
        state: 'synced',
        serverOrderId: answer.order.id,
        serverNumber: answer.order.number,
        syncedAt: new Date().toISOString(),
        error: undefined,
      });
      result.sent++;
      continue;
    }
    if (answer.status === 0 || answer.status >= 500 || answer.code === 'REQUEST_IN_PROGRESS') {
      // No connection or the server is struggling: try again later, keep the order.
      outbox.update(entry.ref, { tries: (entry.tries ?? 0) + 1 });
      result.stoppedBy = 'offline';
      break;
    }
    if (answer.status === 401) {
      result.stoppedBy = 'login';
      break;
    }
    outbox.update(entry.ref, { state: 'failed', error: answer.message, tries: (entry.tries ?? 0) + 1 });
    result.failed++;
  }
  return result;
}

/** Puts a refused order back in the queue (after a manager fixed the menu, for example). */
export function retryEntry(ref: string) {
  outbox.update(ref, { state: 'pending', error: undefined });
  return syncOutbox();
}
