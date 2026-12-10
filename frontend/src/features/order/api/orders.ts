import { api } from '@/lib/api-client';
import type { CartLine, CreatedOrder, OrderTarget } from '../types';

/** Sends only ids, quantities and chosen options. Prices are decided by the server. */
export const createOrder = (target: OrderTarget, lines: CartLine[]) =>
  api<CreatedOrder>('/orders', {
    method: 'POST',
    body: {
      ...target,
      lines: lines.map((l) => ({ menuItemId: l.item.id, quantity: l.quantity, choiceIds: l.choices.map((c) => c.id) })),
    },
  });
