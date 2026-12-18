'use client';

import { useSyncExternalStore } from 'react';
import { getSessionStaff, subscribeSession, type SessionStaff } from './session';

let cached: { raw: string | null; staff: SessionStaff | null } = { raw: null, staff: null };
function snapshot(): SessionStaff | null {
  const raw = typeof document === 'undefined' ? null : document.cookie;
  if (raw !== cached.raw) cached = { raw, staff: getSessionStaff() };
  return cached.staff;
}

/** Who is logged in on this tablet (null on the server and when logged out). For showing only: the API checks the role. */
export function useSessionStaff(): SessionStaff | null {
  return useSyncExternalStore(subscribeSession, snapshot, () => null);
}
