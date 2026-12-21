import type { PaymentMethod } from '@pos/shared/schemas';
import { api } from '@/lib/api-client';

export type PayResult = { orderId: string; total: number; received: number; change: number };

/**
 * Closes the bill. Cash, Bank and Easypaisa all take exactly the total, so `received` is the total
 * and there is no change to give. The server checks the total again and refuses if the bill changed.
 */
export const payOrder = (orderId: string, method: Exclude<PaymentMethod, 'credit'>, total: number) =>
  api<PayResult>(`/orders/${orderId}/pay`, { method: 'POST', body: { method, received: total } });
