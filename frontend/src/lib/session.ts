/**
 * The logged-in staff member on this tablet.
 *
 * Two cookies, both readable by the browser because the API lives on another origin
 * and needs the token in an `Authorization: Bearer` header:
 *   pos_session → the signed token from POST /staff/login (the server checks it on every call)
 *   pos_staff   → name and role, only for showing who is logged in (never trusted)
 *
 * proxy.ts reads pos_session to send logged-out tablets to the login screen.
 */
export const SESSION_COOKIE = 'pos_session';
export const STAFF_COOKIE = 'pos_staff';

export type SessionRole = 'waiter' | 'cashier' | 'manager' | 'kitchen';
export type SessionStaff = { id: string; name: string; role: SessionRole };
export type LoginResult = SessionStaff & { token: string; expiresAt: string };

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}

function writeCookie(name: string, value: string, expires: Date) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Expires=${expires.toUTCString()}; SameSite=Lax${secure}`;
}

export function getSessionToken(): string | null {
  return readCookie(SESSION_COOKIE);
}

export function getSessionStaff(): SessionStaff | null {
  const raw = readCookie(STAFF_COOKIE);
  if (!raw || !getSessionToken()) return null;
  try {
    return JSON.parse(raw) as SessionStaff;
  } catch {
    return null;
  }
}

export function saveSession({ token, expiresAt, id, name, role }: LoginResult) {
  const until = new Date(expiresAt);
  writeCookie(SESSION_COOKIE, token, until);
  writeCookie(STAFF_COOKIE, JSON.stringify({ id, name, role }), until);
  notify();
}

export function clearSession() {
  const past = new Date(0);
  writeCookie(SESSION_COOKIE, '', past);
  writeCookie(STAFF_COOKIE, '', past);
  notify();
}

/** Reads the `exp` inside a token without checking the signature (the API does that). */
export function tokenExpired(token: string, now = Date.now()): boolean {
  const body = token.split('.')[0];
  if (!body) return true;
  try {
    const b64 = body.replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(b64)) as { exp?: number };
    return typeof exp !== 'number' || exp <= now; // exp is in milliseconds
  } catch {
    return true;
  }
}

// Tiny store so components re-render when someone logs in or out.
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((l) => l());
}
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
