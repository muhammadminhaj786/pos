import { isFeatureEnabled } from '@pos/shared/config';
import { connection, newRequestKey } from './connection';
import { env } from './env';
import { network } from './offline/network';
import { clearSession, getSessionToken } from './session';

/** Matches the backend error-handler shape: { error: { code, message } } */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

type Options = Omit<RequestInit, 'body'> & { body?: unknown };

/**
 * How long a write keeps trying after the connection drops (features.offlineMode). Short, because
 * after that the order screen offers to save the order on the tablet and print the slip.
 */
const RETRY_FOR_MS = 30_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** One try gives up after this long, so a button never stays on "Sending…" when the network or server hangs. */
const REQUEST_TIMEOUT_MS = 20_000;

export async function api<T>(path: string, { body, headers, ...init }: Options = {}): Promise<T> {
  const isWrite = (init.method ?? 'GET').toUpperCase() !== 'GET';
  // Every write carries a key: if it is sent again after a dropped connection, the server
  // returns the first answer instead of making a second order or taking a second payment.
  const key = isWrite ? newRequestKey() : undefined;
  const keepTrying = isWrite && isFeatureEnabled('offlineMode');
  const send = () =>
    fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1${path}`, {
      ...init,
      headers: {
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(key ? { 'idempotency-key': key } : {}),
        ...authHeader(),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

  let res: Response | null = null;
  let started = 0; // set on the first failure (Date.now() is not allowed while Next prerenders)
  for (let wait = 1000; ; wait = Math.min(wait * 2, 10_000)) {
    try {
      res = await send();
      // The first try is still running on the server (the answer was lost on the way back).
      if (keepTrying && res.status === 409 && (await res.clone().json().catch(() => null))?.error?.code === 'REQUEST_IN_PROGRESS') {
        res = null;
      }
    } catch {
      res = null;
    }
    if (res) network.markReachable();
    else network.markUnreachable();
    // Wi-Fi is off: no point waiting, let the screen save the order offline straight away.
    if (res || !keepTrying || (typeof navigator !== 'undefined' && navigator.onLine === false)) break;
    started ||= Date.now();
    if (Date.now() - started > RETRY_FOR_MS) break;
    connection.set('retrying');
    await sleep(wait);
  }
  if (keepTrying) connection.set('online');
  if (!res) throw new ApiError(0, 'NETWORK', 'Cannot reach server');
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    // The session ran out or was signed out elsewhere: back to the login screen.
    if (res.status === 401 && data?.error?.code === 'NOT_LOGGED_IN' && typeof window !== 'undefined') {
      // lib/ has no router; a full page load also drops any half-entered order state.
      clearSession();
      const locale = window.location.pathname.split('/')[1] ?? '';
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}/login`);
    }
    throw new ApiError(res.status, data?.error?.code ?? 'UNKNOWN', data?.error?.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

/** In the browser, send the logged-in staff member's token. On the server there is none. */
function authHeader(): Record<string, string> {
  const token = getSessionToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}
