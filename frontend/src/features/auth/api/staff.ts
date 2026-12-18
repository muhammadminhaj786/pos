import { api } from '@/lib/api-client';
import type { LoginResult } from '@/lib/session';
import type { StaffTile } from '../types';

export const getStaff = () => api<StaffTile[]>('/staff');

export const login = (staffId: string, pin: string) =>
  api<LoginResult>('/staff/login', {
    method: 'POST',
    body: { staffId, pin },
  });
