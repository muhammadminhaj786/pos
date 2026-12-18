import { posConfig } from '@pos/shared/config';
import { OrderModel } from '../../db/models/index.ts';

export type TableStatus = 'free' | 'eating' | 'wantsBill';
export type TableView = {
  no: number;
  status: TableStatus;
  orderId?: string;
  orderNumber?: number;
  total?: number;
  /** Minutes since the order was opened. */
  minutes?: number;
  /** Dishes the kitchen has marked ready but the waiter has not taken yet. */
  readyCount?: number;
};

/**
 * The tables screen, built from open dine-in orders. There is no separate "tables" collection:
 * a table is busy exactly when it has an open order, so the two can never disagree.
 */
export const tablesService = {
  async list(now = Date.now()): Promise<TableView[]> {
    const open = await OrderModel.find({ type: 'dine_in', status: { $in: ['open', 'sent'] } })
      .select('number tableNo total billRequestedAt createdAt lines.status lines.servedAt')
      .lean();
    const byTable = new Map(open.map((o) => [o.tableNo, o]));

    // Tables from pos.config.ts, plus any higher number that has an order (e.g. count was lowered).
    const count = Math.max(posConfig.restaurant.tableCount, ...open.map((o) => o.tableNo ?? 0));
    return Array.from({ length: count }, (_, i): TableView => {
      const no = i + 1;
      const o = byTable.get(no);
      if (!o) return { no, status: 'free' };
      return {
        no,
        status: o.billRequestedAt ? 'wantsBill' : 'eating',
        orderId: String(o._id),
        orderNumber: o.number,
        total: o.total,
        minutes: Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60_000)),
        readyCount: o.lines.filter((l) => l.status === 'ready' && !l.servedAt).length,
      };
    });
  },
};
