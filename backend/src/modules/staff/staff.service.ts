import type { ManagerApproval, StaffInput, StaffPatch } from '@pos/shared/schemas';
import { StaffModel } from '../../db/models/index.ts';
import { AppError, conflict, notFound } from '../../lib/errors.ts';
import { hashPin, verifyPin } from '../../lib/pin.ts';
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

  // ── Manager screen ────────────────────────────────────────
  /** Everyone, including people who left (isActive false). Never the PIN hash. */
  listAll: async () => (await StaffModel.find().sort({ isActive: -1, name: 1 })).map((s) => s.toJSON()),

  async create(input: StaffInput) {
    const doc = await StaffModel.create({ name: input.name, role: input.role, avatarColor: input.avatarColor, pinHash: hashPin(input.pin) });
    const { pinHash: _hidden, ...safe } = doc.toJSON() as Record<string, unknown>;
    return safe;
  },

  /** The restaurant must always keep at least one active manager, or nobody could approve anything. */
  async update(id: string, patch: StaffPatch) {
    const doc = await StaffModel.findById(id);
    if (!doc) throw notFound('Staff member');
    const losesManager = doc.role === 'manager' && doc.isActive && ((patch.role && patch.role !== 'manager') || patch.isActive === false);
    if (losesManager && (await StaffModel.countDocuments({ role: 'manager', isActive: true })) <= 1) {
      throw conflict('LAST_MANAGER', 'Keep at least one active manager');
    }
    const { pin, ...rest } = patch;
    doc.set(rest);
    if (pin) {
      doc.set('pinHash', hashPin(pin));
      fails.delete(id);
    }
    await doc.save();
    const { pinHash: _hidden, ...safe } = doc.toJSON() as Record<string, unknown>;
    return safe;
  },

  /** Test helper: clear wrong-PIN locks. */
  resetLocks: () => fails.clear(),
};
