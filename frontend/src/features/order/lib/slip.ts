import { orderTotals } from '@pos/shared';
import { posConfig } from '@pos/shared/config';
import { pickText, type LocalizedText } from '@pos/shared/i18n';
import { slipNumber, type SlipData, type SlipLine } from '@/lib/offline/slip';
import type { OutboxLine } from '@/lib/offline/outbox';
import type { CartLine, OrderTarget, ServerOrder } from '../types';

const extraOf = (choices: { name: LocalizedText }[], deal?: { name: LocalizedText; quantity: number }[]) => {
  const parts = [...choices.map((c) => pickText(c.name, 'en')), ...(deal ?? []).map((d) => `${d.quantity}x ${pickText(d.name, 'en')}`)];
  return parts.length ? parts.join(', ') : undefined;
};

export const cartSlipLines = (lines: CartLine[]): SlipLine[] =>
  lines.map((l) => ({ name: l.item.name, extra: extraOf(l.choices, l.item.dealItems), quantity: l.quantity, rate: l.unitPrice }));

/** Cart rows as they are kept in the offline queue (ids for the server, names and prices for the slip). */
export const cartOutboxLines = (lines: CartLine[]): OutboxLine[] =>
  lines.map((l) => ({
    menuItemId: l.item.id,
    quantity: l.quantity,
    choiceIds: l.choices.map((c) => c.id),
    name: l.item.name,
    choiceNames: l.choices.map((c) => c.name),
    unitPrice: l.unitPrice,
  }));

/**
 * The Pre Bill for an order: food already on the server (not removed) plus food in the cart.
 * Discount and tax use the same maths as the server.
 */
export function orderSlip({
  order,
  cart = [],
  target,
  waiter,
  user,
  offlineNo,
  customer,
}: {
  order: ServerOrder | null;
  cart?: CartLine[];
  target: OrderTarget;
  waiter: string;
  user: string;
  /** Set when the order (or this round) was saved offline: "OFF-0007". */
  offlineNo?: string;
  customer?: SlipData['customer'];
}): SlipData {
  const saved = (order?.lines ?? []).filter((l) => l.status !== 'void');
  const lines: SlipLine[] = [
    ...saved.map((l) => ({ name: l.name, extra: extraOf(l.choices, l.dealItems), quantity: l.quantity, rate: l.unitPrice })),
    ...cartSlipLines(cart),
  ];
  const totals = orderTotals(
    lines.map((l) => ({ unitPrice: l.rate, quantity: l.quantity })),
    order?.discount ?? null,
    posConfig.tax.percent,
  );
  const number = order ? slipNumber(order.number) : null;
  return {
    orderNo: offlineNo ? (number ? `${number} + ${offlineNo}` : offlineNo) : (number ?? '-'),
    type: target.type,
    tableNo: target.type === 'dine_in' ? target.tableNo : undefined,
    waiter,
    user,
    at: order?.createdAt ?? new Date().toISOString(),
    lines,
    discount: totals.discount || undefined,
    tax: totals.tax || undefined,
    net: totals.total,
    customer: customer ?? order?.customer ?? null,
    offline: Boolean(offlineNo),
  };
}
