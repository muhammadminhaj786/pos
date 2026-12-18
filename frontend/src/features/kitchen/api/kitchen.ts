import { api } from '@/lib/api-client';
import type { KitchenBoard } from '../types';

export const getTickets = () => api<KitchenBoard>('/kitchen/tickets');
export const setLineReady = (orderId: string, lineId: string, ready: boolean) =>
  api<unknown>(`/orders/${orderId}/lines/${lineId}/ready`, { method: 'POST', body: { ready } });
export const setTicketReady = (orderId: string) => api<unknown>(`/orders/${orderId}/ready`, { method: 'POST' });
