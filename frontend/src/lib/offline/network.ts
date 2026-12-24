import { env } from '@/lib/env';

/**
 * Offline mode: can this tablet reach the server right now?
 * `navigator.onLine` only knows about Wi-Fi; the internet or the server can still be down.
 * So the answer also follows real requests: a failed one marks the tablet offline, the next
 * answer from the server marks it online again (see check() and markReachable()).
 */
export type NetState = 'online' | 'offline';

let state: NetState = 'online';
const listeners = new Set<() => void>();

function set(next: NetState) {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
}

export const network = {
  get: (): NetState => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  markUnreachable: () => set('offline'),
  markReachable: () => set('online'),
};

/** Asks the server's /health. True = reachable. Never throws. */
export async function check(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    set('offline');
    return false;
  }
  try {
    const res = await fetch(`${env.NEXT_PUBLIC_API_URL}/health`, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    set(res.ok ? 'online' : 'offline');
    return res.ok;
  } catch {
    set('offline');
    return false;
  }
}

if (typeof window !== 'undefined') {
  if (navigator.onLine === false) state = 'offline';
  window.addEventListener('offline', () => set('offline'));
  window.addEventListener('online', () => void check());
}
