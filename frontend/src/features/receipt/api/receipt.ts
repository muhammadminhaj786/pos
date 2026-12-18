import type { Receipt } from '@pos/shared';
import { api } from '@/lib/api-client';

export const getReceipt = (orderId: string) => api<Receipt>(`/orders/${orderId}/receipt`);
