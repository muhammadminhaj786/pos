import { api } from '@/lib/api-client';
import type { Customer, CustomerDraft, ServerOrder } from '../types';

export const searchCustomers = (q: string) => api<Customer[]>(`/customers?q=${encodeURIComponent(q)}`);

export const setOrderCustomer = (orderId: string, customer: CustomerDraft) =>
  api<ServerOrder>(`/orders/${orderId}/customer`, { method: 'POST', body: { customer } });
