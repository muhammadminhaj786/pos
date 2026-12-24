import type { LocalizedText } from '@pos/shared/i18n';
import { newRequestKey } from '@/lib/connection';

/** Same shapes as the order feature's types (lib/ must not import features). */
export type OfflineTarget = { type: 'dine_in'; tableNo: number } | { type: 'takeaway' | 'delivery' };
export type OfflineCustomer = { name: string; phone: string; address?: string };

/**
 * Offline mode: orders saved on this tablet while the server could not be reached.
 * Kept in localStorage (a restaurant tablet saves a few dozen at most), sent by sync.ts
 * when the connection is back. Each one carries a random `ref`: the server keeps it on the
 * order, so sending the same saved order twice never makes two orders.
 */
export type OutboxLine = {
  menuItemId: string;
  quantity: number;
  choiceIds: string[];
  /** For the slip and the list only: the server prices the order again when it arrives. */
  name: LocalizedText;
  choiceNames: LocalizedText[];
  unitPrice: number;
};

export type OutboxState = 'pending' | 'synced' | 'failed';

export type OutboxEntry = {
  ref: string;
  /** "OFF-0007": printed on the slip until the server gives the real number. */
  slipNo: string;
  takenAt: string;
  target: OfflineTarget;
  /** The open order this round belongs to, when the tablet knew it before the connection dropped. */
  orderId?: string;
  orderNumber?: number;
  customer?: OfflineCustomer | null;
  lines: OutboxLine[];
  total: number;
  staff: { id: string; name: string } | null;
  state: OutboxState;
  /** Why the server refused it (state failed), in the server's words. */
  error?: string;
  serverOrderId?: string;
  serverNumber?: number;
  syncedAt?: string;
  tries?: number;
};

const KEY = 'pos_offline_outbox_v1';
const SEQ_KEY = 'pos_offline_seq_v1';
/** Sent orders stay in the list for a day, so staff can see what went through and reprint. */
const KEEP_SYNCED_MS = 24 * 3600_000;

let cache: OutboxEntry[] | null = null;
const listeners = new Set<() => void>();
const EMPTY: OutboxEntry[] = [];

function read(): OutboxEntry[] {
  if (typeof localStorage === 'undefined') return EMPTY;
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    cache = Array.isArray(raw) ? (raw as OutboxEntry[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: OutboxEntry[]) {
  const now = Date.now();
  cache = next.filter((e) => e.state !== 'synced' || !e.syncedAt || now - new Date(e.syncedAt).getTime() < KEEP_SYNCED_MS);
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Storage full: keep working from memory; the list still shows on this screen.
  }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  // Another tab on the same tablet saved or sent an order.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    cache = null;
    listeners.forEach((l) => l());
  });
}

function nextSlipNo(): string {
  let n = 0;
  try {
    n = Number(localStorage.getItem(SEQ_KEY) ?? '0') + 1;
    localStorage.setItem(SEQ_KEY, String(n));
  } catch {
    n = Math.floor(Math.random() * 9000) + 1000;
  }
  return `OFF-${String(n).padStart(4, '0')}`;
}

export const outbox = {
  list: read,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  pendingCount: () => read().filter((e) => e.state === 'pending').length,

  /** Saves an order (or a new round for an open order) taken without a connection. */
  add(entry: Omit<OutboxEntry, 'ref' | 'slipNo' | 'takenAt' | 'state'> & { ref?: string }): OutboxEntry {
    const saved: OutboxEntry = {
      ...entry,
      ref: entry.ref ?? `off_${newRequestKey()}`,
      slipNo: nextSlipNo(),
      takenAt: new Date().toISOString(),
      state: 'pending',
    };
    write([...read(), saved]);
    return saved;
  },

  update(ref: string, change: Partial<OutboxEntry>) {
    write(read().map((e) => (e.ref === ref ? { ...e, ...change } : e)));
  },

  /** Staff removed a refused order from the list (after sorting it out by hand). */
  remove(ref: string) {
    write(read().filter((e) => e.ref !== ref));
  },

  /** Pending rounds for a table, shown on the offline screen so staff know what is waiting. */
  pendingForTable: (tableNo: number) =>
    read().filter((e) => e.state === 'pending' && e.target.type === 'dine_in' && e.target.tableNo === tableNo),
};
