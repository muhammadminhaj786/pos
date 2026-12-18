/**
 * Whether the tablet can reach the API right now. The api client reports here while it
 * retries a write after a dropped connection; ConnectionBanner shows it.
 */
type State = 'online' | 'retrying';

let state: State = 'online';
const listeners = new Set<() => void>();

export const connection = {
  get: (): State => state,
  set(next: State) {
    if (next === state) return;
    state = next;
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** A random key for one write. crypto.randomUUID needs https; getRandomValues also works on a LAN over http. */
export function newRequestKey() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
