import type { Category, MenuItem, OptionGroup, StaffRole } from '@pos/shared/schemas';

export type { Category, MenuItem, OptionGroup, StaffRole };

/** A staff member as the manager sees them (never the PIN). */
export type AdminStaff = { id: string; name: string; role: StaffRole; avatarColor: string; isActive: boolean };

export type AdminSection = 'menu' | 'staff' | 'reports';
