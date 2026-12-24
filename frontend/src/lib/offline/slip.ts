import { pickText, type LocalizedText } from '@pos/shared/i18n';
import type { OutboxEntry } from './outbox';

/** What the Pre Bill slip shows (components/print/pre-bill.tsx). */
export type SlipLine = { name: LocalizedText; extra?: string; quantity: number; rate: number };

export type SlipData = {
  orderNo: string;
  type: 'dine_in' | 'takeaway' | 'delivery';
  tableNo?: number;
  waiter: string;
  user: string;
  /** When the order was taken (ISO). */
  at: string;
  lines: SlipLine[];
  discount?: number;
  tax?: number;
  net: number;
  customer?: { name: string; phone: string; address?: string } | null;
  /** Saved on the tablet without internet and not on the server yet. */
  offline?: boolean;
};

/** "000128": the server's bill number, padded like the numbers on paper slips. */
export const slipNumber = (n: number) => String(n).padStart(6, '0');

/** A slip for an order saved offline. After it reached the server, the slip shows the real number too. */
export function slipFromEntry(e: OutboxEntry, user: string, totals?: { discount?: number; tax?: number }): SlipData {
  return {
    orderNo: e.serverNumber ? `${slipNumber(e.serverNumber)} (${e.slipNo})` : e.slipNo,
    type: e.target.type,
    tableNo: e.target.type === 'dine_in' ? e.target.tableNo : undefined,
    waiter: e.staff?.name ?? '-',
    user,
    at: e.takenAt,
    lines: e.lines.map((l) => ({
      name: l.name,
      extra: l.choiceNames.length ? l.choiceNames.map((c) => pickText(c, 'en')).join(', ') : undefined,
      quantity: l.quantity,
      rate: l.unitPrice,
    })),
    ...totals,
    net: e.total,
    customer: e.customer ?? null,
    offline: e.state !== 'synced',
  };
}
