import type { ManagerApproval } from '@pos/shared/schemas';
import { StaffModel } from '../../db/models/index.ts';
import { AppError } from '../../lib/errors.ts';
import { verifyPin } from '../../lib/pin.ts';
import type { SessionStaff } from '../../lib/session.ts';

/**
 * Wrong-PIN lock: after MAX_FAILS wrong PINs for one person, that person is locked for LOCK_MS.
 * Kept in memory: a 4-digit PIN cannot be guessed in 5 tries, and a restart only resets the counter.
 */
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60_000;
const fails = new Map<string, { count: number; lockedUntil: number }>();

function checkLock(staffId: string, now: number) {
  const f = fails.get(staffId);
  if (f && f.lockedUntil > now) {
    const minutes = Math.ceil((f.lockedUntil - now) / 60_000);
    throw new AppError(429, 'TOO_MANY_TRIES', `Too many wrong PINs. Try again in ${minutes} min`);
  }
}

function recordFail(staffId: string, now: number) {
  const f = fails.get(staffId) ?? { count: 0, lockedUntil: 0 };
  f.count += 1;
  if (f.count >= MAX_FAILS) {
    f.count = 0;
    f.lockedUntil = now + LOCK_MS;
  }
  fails.set(staffId, f);
}

/** Checks a PIN for one staff member (with the wrong-PIN lock). Returns the member or throws. */
async function checkPin(staffId: string, pin: string, wrongCode = 'WRONG_PIN'): Promise<SessionStaff> {
  const now = Date.now();
  checkLock(staffId, now);
  const member = await StaffModel.findById(staffId).select('+pinHash');
  if (!member || !member.isActive || !verifyPin(pin, member.pinHash)) {
    recordFail(staffId, now);
    throw new AppError(401, wrongCode, 'Wrong PIN');
  }
  fails.delete(staffId);
  return { id: String(member._id), name: member.name, role: member.role };
}

export const staffService = {
  login: (staffId: string, pin: string) => checkPin(staffId, pin),

  /**
   * A manager's approval for a protected action (void sent food, discount).
   * A logged-in manager approves their own actions without typing their PIN again.
   */
  async approveAsManager(actor: SessionStaff, approval?: Partial<ManagerApproval>): Promise<SessionStaff> {
    if (actor.role === 'manager') return actor;
    if (!approval?.managerId || !approval.managerPin) {
      throw new AppError(403, 'MANAGER_PIN_REQUIRED', 'A manager must enter their PIN');
    }
    const manager = await checkPin(approval.managerId, approval.managerPin, 'WRONG_MANAGER_PIN');
    if (manager.role !== 'manager') throw new AppError(403, 'NOT_A_MANAGER', 'Only a manager can approve this');
    return manager;
  },

  /** Test helper: clear wrong-PIN locks. */
  resetLocks: () => fails.clear(),
};
