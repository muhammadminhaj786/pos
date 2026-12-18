import { env } from './env';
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

export async function api<T>(path: string, { body, headers, ...init }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/v1${path}`, {
      ...init,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...authHeader(), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach server');
  }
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
