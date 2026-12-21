import type { Types } from 'mongoose';
import { businessDate, businessDayRange } from '@pos/shared';
import type { LocalizedText } from '@pos/shared/i18n';
import { posConfig } from '@pos/shared/config';
import type { DayCloseInput, ReportQuery } from '@pos/shared/schemas';
import { DayCloseModel, OrderModel, StaffModel } from '../../db/models/index.ts';
import { conflict } from '../../lib/errors.ts';
import { creditService } from '../credit/credit.service.ts';

const { timeZone, dayStartsAtHour } = posConfig.business;

type Method = 'cash' | 'card' | 'bank' | 'wallet' | 'credit';
type OrderType = 'dine_in' | 'takeaway' | 'delivery';

/** The fields a report reads. Discount and tax are optional: older orders have neither. */
type ReportOrder = {
  _id: Types.ObjectId;
  type: OrderType;
  status: string;
  subtotal: number;
  total: number;
  discount?: { amount?: number } | null;
  tax?: number | null;
  createdAt: Date;
  voidedAt?: Date | null;
  payment?: { method: Method; amount: number; paidAt: Date } | null;
  lines: { menuItemId?: Types.ObjectId | null; name: LocalizedText; unitPrice: number; quantity: number; status: string; voidedAt?: Date | null }[];
};

export const today = () => businessDate(new Date(), timeZone, dayStartsAtHour);

/** The moments a report covers. One day, a span of days, or today. */
export function reportRange(q: ReportQuery) {
  const fromDate = q.from ?? q.date ?? today();
  const toDate = q.to ?? q.date ?? fromDate;
  const from = businessDayRange(fromDate, timeZone, dayStartsAtHour).from;
  const to = businessDayRange(toDate, timeZone, dayStartsAtHour).to;
  return { fromDate, toDate, from, to };
}

const emptyMethods = (): Record<Method, { count: number; amount: number }> => ({
  cash: { count: 0, amount: 0 },
  card: { count: 0, amount: 0 },
  bank: { count: 0, amount: 0 },
  wallet: { count: 0, amount: 0 },
  credit: { count: 0, amount: 0 },
});

async function summarize(q: ReportQuery) {
  const range = reportRange(q);
  const { from, to } = range;

  const [paid, voided, touched, open, creditCollected] = await Promise.all([
    OrderModel.find({ status: 'paid', 'payment.paidAt': { $gte: from, $lt: to } }).lean<ReportOrder[]>(),
    OrderModel.find({ status: 'void', voidedAt: { $gte: from, $lt: to } }).lean<ReportOrder[]>(),
    // Lines removed after the kitchen had them, in orders that were not cancelled as a whole.
    OrderModel.find({ status: { $ne: 'void' }, 'lines.voidedAt': { $gte: from, $lt: to } }).lean<ReportOrder[]>(),
    OrderModel.find({ status: { $in: ['open', 'sent'] } }).lean<ReportOrder[]>(),
    // Udhar paid back in this span. Not a sale (the sale was counted when the bill went on udhar),
    // but cash paid back is in the drawer.
    creditService.collected(from, to),
  ]);

  const byMethod = emptyMethods();
  const byType: Record<OrderType, { count: number; amount: number }> = {
    dine_in: { count: 0, amount: 0 },
    takeaway: { count: 0, amount: 0 },
    delivery: { count: 0, amount: 0 },
  };
  const byHour = new Map<number, { count: number; amount: number }>();
  const byDay = new Map<string, { count: number; amount: number }>();
  const items = new Map<string, { menuItemId: string; name: LocalizedText; quantity: number; amount: number }>();
  let sales = 0;
  let discounts = 0;
  let tax = 0;
  let gross = 0;
  const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' });

  for (const o of paid) {
    const p = o.payment!;
    sales += o.total;
    gross += o.subtotal;
    discounts += o.discount?.amount ?? 0;
    tax += o.tax ?? 0;
    byMethod[p.method].count += 1;
    byMethod[p.method].amount += o.total;
    byType[o.type].count += 1;
    byType[o.type].amount += o.total;
    const hour = Number(hourFmt.format(p.paidAt));
    const h = byHour.get(hour) ?? { count: 0, amount: 0 };
    h.count += 1;
    h.amount += o.total;
    byHour.set(hour, h);
    const day = businessDate(p.paidAt, timeZone, dayStartsAtHour);
    const d = byDay.get(day) ?? { count: 0, amount: 0 };
    d.count += 1;
    d.amount += o.total;
    byDay.set(day, d);
    for (const l of o.lines) {
      if (l.status === 'void') continue;
      // Open items have no menu item: group them by their typed name.
      const key = l.menuItemId ? String(l.menuItemId) : `open:${l.name.en.toLowerCase()}`;
      const it = items.get(key) ?? { menuItemId: key, name: l.name, quantity: 0, amount: 0 };
      it.quantity += l.quantity;
      it.amount += l.unitPrice * l.quantity;
      items.set(key, it);
    }
  }

  let voidLines = 0;
  let voidLinesValue = 0;
  for (const o of touched) {
    for (const l of o.lines) {
      if (l.status === 'void' && l.voidedAt && l.voidedAt >= from && l.voidedAt < to) {
        voidLines += l.quantity;
        voidLinesValue += l.unitPrice * l.quantity;
      }
    }
  }

  return {
    ...range,
    timeZone,
    orders: paid.length,
    sales,
    gross,
    discounts,
    tax,
    average: paid.length ? Math.round(sales / paid.length) : 0,
    byMethod,
    creditCollected,
    byType,
    byHour: [...byHour.entries()].sort(([a], [b]) => a - b).map(([hour, v]) => ({ hour, ...v })),
    /** Business days that had sales, oldest first (for a month or any span). */
    byDay: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v })),
    topItems: [...items.values()].sort((a, b) => b.quantity - a.quantity || b.amount - a.amount).slice(0, 10),
    voids: {
      orders: voided.length,
      ordersValue: voided.reduce((s, o) => s + o.subtotal, 0),
      lines: voidLines,
      linesValue: voidLinesValue,
    },
    open: { count: open.length, amount: open.reduce((s, o) => s + o.total, 0) },
  };
}

export type Summary = Awaited<ReturnType<typeof summarize>>;

const toApiClose = (doc: { toJSON: () => Record<string, unknown> }) => doc.toJSON();

export const reportsService = {
  summary: summarize,

  /** What closing `date` would record now, and the close if it was already done. */
  async dayCloseStatus(date = today()) {
    const summary = await summarize({ date });
    const existing = await DayCloseModel.findOne({ date });
    return {
      date,
      summary,
      cashSales: summary.byMethod.cash.amount,
      udharCash: summary.creditCollected.cash.amount,
      closed: existing ? toApiClose(existing) : null,
    };
  },

  async closeDay(input: DayCloseInput & { countedCash: number }, staffId: string) {
    const date = input.date ?? today();
    if (await DayCloseModel.exists({ date })) throw conflict('DAY_ALREADY_CLOSED', `${date} is already closed`);
    const summary = await summarize({ date });
    if (summary.open.count > 0 && !input.closeWithOpenOrders) {
      throw conflict('OPEN_ORDERS_LEFT', `${summary.open.count} orders are not paid yet`);
    }
    const staff = await StaffModel.findById(staffId);
    const openingCash = input.openingCash ?? 0;
    const cashSales = summary.byMethod.cash.amount;
    const udharCash = summary.creditCollected.cash.amount;
    const expectedCash = openingCash + cashSales + udharCash;
    try {
      const doc = await DayCloseModel.create({
        date,
        closedBy: staffId,
        closedByName: staff?.name ?? 'Manager',
        openingCash,
        cashSales,
        udharCash,
        expectedCash,
        countedCash: input.countedCash,
        difference: input.countedCash - expectedCash,
        openOrdersLeft: summary.open.count,
        note: input.note,
        summary,
      });
      return toApiClose(doc);
    } catch (e) {
      // Two managers pressing Close at the same moment: the unique date index lets one win.
      if ((e as { code?: number }).code === 11000) throw conflict('DAY_ALREADY_CLOSED', `${date} is already closed`);
      throw e;
    }
  },

  async listCloses(limit = 30) {
    const docs = await DayCloseModel.find().select('-summary').sort({ date: -1 }).limit(limit);
    return docs.map(toApiClose);
  },
};
