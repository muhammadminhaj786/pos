import type { ManagerApproval } from '@/features/auth';
import { api } from '@/lib/api-client';
import type { CartLine, CustomerDraft, OrderTarget, ServerOrder } from '../types';

/** Sends only ids, quantities and chosen options. Prices are decided by the server. */
const toInput = (lines: CartLine[]) =>
  lines.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity, choiceIds: l.choices.map((c) => c.id) }));

/** `offlineRef`: the round's id, so a copy saved offline and sent later is never added twice. */
export const createOrder = (target: OrderTarget, lines: CartLine[], send: boolean, customer?: CustomerDraft | null, offlineRef?: string) =>
  api<ServerOrder>('/orders', { method: 'POST', body: { ...target, lines: toInput(lines), send, ...(customer && { customer }), ...(offlineRef && { offlineRef }) } });

export const addLines = (orderId: string, lines: CartLine[], send: boolean, offlineRef?: string) =>
  api<ServerOrder>(`/orders/${orderId}/lines`, { method: 'POST', body: { lines: toInput(lines), send, ...(offlineRef && { offlineRef }) } });

export const getOrder = (orderId: string) => api<ServerOrder>(`/orders/${orderId}`);

/** The open order on a table, if there is one. */
export async function findTableOrder(tableNo: number): Promise<ServerOrder | null> {
  const list = await api<ServerOrder[]>(`/orders?active=true&type=dine_in&tableNo=${tableNo}`);
  return list[0] ?? null;
}

export const sendOrder = (orderId: string) => api<ServerOrder>(`/orders/${orderId}/send`, { method: 'POST' });

export const removeLine = (orderId: string, lineId: string, approval?: ManagerApproval) =>
  api<ServerOrder>(`/orders/${orderId}/lines/${lineId}/remove`, { method: 'POST', body: { ...approval } });

export const voidOrder = (orderId: string, reason: string, approval?: ManagerApproval) =>
  api<ServerOrder>(`/orders/${orderId}/void`, { method: 'POST', body: { reason, ...approval } });

export const setDiscount = (orderId: string, body: { kind: 'percent' | 'amount'; value: number; reason: string; managerId?: string; managerPin?: string }) =>
  api<ServerOrder>(`/orders/${orderId}/discount`, { method: 'POST', body });
export const removeDiscount = (orderId: string) => api<ServerOrder>(`/orders/${orderId}/discount/remove`, { method: 'POST' });
export const pickedUp = (orderId: string) => api<ServerOrder>(`/orders/${orderId}/picked-up`, { method: 'POST' });
export const requestBill = (orderId: string) => api<ServerOrder>(`/orders/${orderId}/request-bill`, { method: 'POST' });
export const addOpenItem = (orderId: string, body: { name: string; price: number; quantity: number; managerId?: string; managerPin?: string }) =>
  api<ServerOrder>(`/orders/${orderId}/open-item`, { method: 'POST', body });
