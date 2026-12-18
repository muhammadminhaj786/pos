import { z } from 'zod';
import { idSchema } from './common.ts';

/** waiter takes orders · cashier also takes money · manager can do everything · kitchen sees the kitchen screen only. */
export const staffRoleSchema = z.enum(['waiter', 'cashier', 'manager', 'kitchen']);
export const pinSchema = z.string().regex(/^\d{4}$/, 'PIN is 4 digits');

export const staffSchema = z.object({
  id: idSchema,
  name: z.string(),
  role: staffRoleSchema,
  avatarColor: z.string(),
});

export const loginSchema = z.object({ staffId: idSchema, pin: pinSchema });

/** A manager approving something on another person's tablet (void, discount): their id + PIN. */
export const managerApprovalSchema = z.object({ managerId: idSchema, managerPin: pinSchema });

export type StaffRole = z.infer<typeof staffRoleSchema>;
export type StaffMember = z.infer<typeof staffSchema>;
export type ManagerApproval = z.infer<typeof managerApprovalSchema>;

/** Manager screen: add a staff member. */
export const staffInputSchema = z.object({
  name: z.string().trim().min(1).max(40),
  role: staffRoleSchema,
  pin: pinSchema,
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0F766E'),
});

/** Manager screen: change a staff member. A new PIN replaces the old one. */
export const staffPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(40),
    role: staffRoleSchema,
    pin: pinSchema,
    avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    isActive: z.boolean(),
  })
  .partial();

export type StaffInput = z.infer<typeof staffInputSchema>;
export type StaffPatch = z.infer<typeof staffPatchSchema>;
