import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** scrypt "salt:hash" of a 4-digit PIN. The PIN itself is never stored. */
export const hashPin = (pin: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
};

export const verifyPin = (pin: string, stored: string | undefined | null) => {
  const [salt, hash] = (stored ?? '').split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(pin, salt, 32);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};
