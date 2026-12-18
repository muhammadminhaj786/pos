import type { Types } from 'mongoose';
import type { LocalizedText } from '@pos/shared/i18n';
import { OrderModel } from '../../db/models/index.ts';
import { requireFeature } from '../orders/orders.service.ts';

/** How long a finished ticket stays in the "ready" strip, so the cook can undo a wrong tap. */
const RECENT_MS = 15 * 60_000;
/** Paid orders older than this are not looked at (a takeaway paid this morning is long gone). */
const LOOKBACK_MS = 24 * 3_600_000;

type KitchenOrder = {
  _id: Types.ObjectId;
  number: number;
  type: 'dine_in' | 'takeaway' | 'delivery';
  tableNo?: number | null;
  status: string;
  customer?: { name: string } | null;
  createdAt: Date;
  lines: {
    _id: Types.ObjectId;
    name: LocalizedText;
    choices: { name: LocalizedText }[];
    dealItems?: { name: LocalizedText; quantity: number }[];
    quantity: number;
    note?: string | null;
    status: string;
    sentAt?: Date | null;
    readyAt?: Date | null;
  }[];
};

export type KitchenTicket = {
  orderId: string;
  number: number;
  type: KitchenOrder['type'];
  tableNo: number | null;
  customerName: string | null;
  paid: boolean;
  /** When the oldest dish still cooking was sent; null when all are ready. */
  waitingSince: string | null;
  readyAt: string | null;
  /** dealItems: the dishes inside a deal, already multiplied by the number of deals. */
  lines: { id: string; name: LocalizedText; choices: LocalizedText[]; dealItems: { name: LocalizedText; quantity: number }[]; quantity: number; note: string | null; status: 'sent' | 'ready'; sentAt: string | null }[];
};

const iso = (d?: Date | null) => (d ? new Date(d).toISOString() : null);

export const kitchenService = {
  /**
   * Tickets for the kitchen screen. `cooking` = at least one dish not ready, oldest first.
   * `ready` = everything ready in the last few minutes, newest first (for undo).
   */
  async tickets(now = Date.now()): Promise<{ cooking: KitchenTicket[]; ready: KitchenTicket[] }> {
    requireFeature('kitchenDisplay');
    const orders = await OrderModel.find({
      status: { $in: ['open', 'sent', 'paid'] },
      createdAt: { $gte: new Date(now - LOOKBACK_MS) },
      'lines.status': { $in: ['sent', 'ready'] },
    })
      .select('number type tableNo status customer createdAt lines')
      .lean<KitchenOrder[]>();

    const cooking: KitchenTicket[] = [];
    const ready: KitchenTicket[] = [];
    for (const o of orders) {
      const lines = o.lines.filter((l) => l.status === 'sent' || l.status === 'ready');
      const waiting = lines.filter((l) => l.status === 'sent');
      const lastReady = Math.max(0, ...lines.map((l) => (l.readyAt ? new Date(l.readyAt).getTime() : 0)));
      if (waiting.length === 0 && now - lastReady > RECENT_MS) continue;

      const ticket: KitchenTicket = {
        orderId: String(o._id),
        number: o.number,
        type: o.type,
        tableNo: o.tableNo ?? null,
        customerName: o.customer?.name ?? null,
        paid: o.status === 'paid',
        waitingSince: iso(waiting.map((l) => l.sentAt).filter(Boolean).sort((a, b) => +a! - +b!)[0] ?? (waiting.length ? o.createdAt : null)),
        readyAt: waiting.length ? null : iso(new Date(lastReady)),
        lines: lines.map((l) => ({
          id: String(l._id),
          name: l.name,
          choices: l.choices.map((c) => c.name),
          dealItems: (l.dealItems ?? []).map((d) => ({ name: d.name, quantity: d.quantity * l.quantity })),
          quantity: l.quantity,
          note: l.note ?? null,
          status: l.status as 'sent' | 'ready',
          sentAt: iso(l.sentAt),
        })),
      };
      (waiting.length ? cooking : ready).push(ticket);
    }
    cooking.sort((a, b) => a.waitingSince!.localeCompare(b.waitingSince!));
    ready.sort((a, b) => b.readyAt!.localeCompare(a.readyAt!));
    return { cooking, ready };
  },
};
