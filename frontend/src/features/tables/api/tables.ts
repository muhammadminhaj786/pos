import { api } from '@/lib/api-client';
import type { ActiveOrder, DiningTable } from '../types';

export const getTables = () => api<DiningTable[]>('/tables');

export const getActiveOrders = (type: 'takeaway' | 'delivery') => api<ActiveOrder[]>(`/orders?active=true&type=${type}`);
