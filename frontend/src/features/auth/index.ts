// Public API of the auth feature. Other code imports from '@/features/auth' only.
export { LoginForm } from './components/login-form';
export { PinPad } from './components/pin-pad';
export { ManagerPinDialog, isManagerLoggedIn, type ManagerApproval } from './components/manager-pin-dialog';
export { getStaff, login } from './api/staff';
export type { StaffTile, StaffRole } from './types';
