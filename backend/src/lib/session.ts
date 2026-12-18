import { createHmac, timingSafeEqual } from 'node:crypto';
import type { StaffRole } from '@pos/shared/schemas';

/** What a signed session token carries. Kept small: the tablet sends it on every request. */
export type SessionStaff = { id: string; name: string; role: StaffRole };
type Payload = SessionStaff & { exp: number };

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');
const sign = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest('base64url');

/** "payload.signature" (HMAC-SHA256). Stateless: no session table needed, and a restart keeps everyone logged in. */
export function createSessionToken(staff: SessionStaff, secret: string, hours: number, now = Date.now()) {
  const payload: Payload = { id: staff.id, name: staff.name, role: staff.role, exp: now + hours * 3_600_000 };
  const body = b64(JSON.stringify(payload));
  return { token: `${body}.${sign(body, secret)}`, expiresAt: new Date(payload.exp).toISOString() };
}

/** Returns the staff member, or null when the token is missing, tampered with or expired. */
export function verifySessionToken(token: string | undefined, secret: string, now = Date.now()): SessionStaff | null {
  if (!token) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body, secret));
  const actual = Buffer.from(mac);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString()) as Payload;
    if (typeof p.exp !== 'number' || p.exp < now) return null;
    return { id: p.id, name: p.name, role: p.role };
  } catch {
    return null;
  }
}
