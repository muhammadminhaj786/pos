import { api } from '@/lib/api-client';
import type { StaffTile } from '../types';

export const getStaff = () => api<StaffTile[]>('/staff');

export const login = (staffId: string, pin: string) =>
  api<{ id: string; name: string; role: string }>('/staff/login', {
    method: 'POST',
    body: { staffId, pin },
  });
