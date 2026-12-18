import { posConfig } from '@pos/shared/config';
import { env } from '../../config/env.ts';
import { OrderModel } from '../../db/models/index.ts';
import { AppError, badRequest, notFound } from '../../lib/errors.ts';
import { createAdapter, FiscalError, type FiscalInvoice } from './fiscal.adapter.ts';

/** How many automatic tries before a bill waits for a manager to press Retry. */
const MAX_AUTO_ATTEMPTS = 10;

function adapter() {
  const made = createAdapter(env);
  if ('missing' in made) throw new AppError(500, 'TAX_NOT_SET_UP', `Tax reporting is on but not set up. Set ${made.missing} in backend/.env`);
  return made.adapter;
}

type PaidOrder = {
  _id: unknown;
  number: number;
  subtotal: number;
  total: number;
  tax?: number | null;
  discount?: { amount: number } | null;
  customer?: { name?: string | null; phone?: string | null } | null;
  payment?: { method: string; paidAt?: Date | null } | null;
  lines: { status: string; menuItemId?: unknown; name: { en: string }; quantity: number; unitPrice: number }[];
};

function invoiceOf(o: PaidOrder): FiscalInvoice {
  return {
    usin: `${String(o._id)}`,
    paidAt: o.payment?.paidAt ?? new Date(),
    method: (o.payment?.method ?? 'cash') as FiscalInvoice['method'],
    buyer: o.customer ? { name: o.customer.name ?? undefined, phone: o.customer.phone ?? undefined } : undefined,
    subtotal: o.subtotal,
    discount: o.discount?.amount ?? 0,
    tax: o.tax ?? 0,
    total: o.total,
    taxPercent: posConfig.tax.percent,
    lines: o.lines
      .filter((l) => l.status !== 'void')
      .map((l) => ({ code: l.menuItemId ? String(l.menuItemId) : 'OPEN', name: l.name.en, quantity: l.quantity, amount: l.unitPrice * l.quantity })),
  };
}

/**
 * Tax authority invoices (features.taxIntegration). A paid bill is never undone because the
 * authority is down: the invoice is marked failed and sent again later.
 */
export const fiscalService = {
  enabled: () => posConfig.features.taxIntegration,

  /** Throws at startup when the feature is on and env is incomplete, so the shop finds out before the first bill. */
  checkSetup() {
    if (fiscalService.enabled()) adapter();
  },

  /** Sends one paid order. Returns the fiscal state stored on it. Only one sender wins at a time. */
  async send(orderId: string) {
    const a = adapter();
    // First send (no fiscal yet) or a resend of a failed one. Either way the bill is claimed as pending.
    const claimed =
      (await OrderModel.findOneAndUpdate(
        { _id: orderId, status: 'paid', fiscal: null },
        { $set: { fiscal: { authority: a.authority, status: 'pending', attempts: 1, invoiceNumber: null, lastError: null, sentAt: null } } },
        { returnDocument: 'after' },
      ).lean()) ??
      (await OrderModel.findOneAndUpdate(
        { _id: orderId, status: 'paid', 'fiscal.status': 'failed' },
        { $set: { 'fiscal.authority': a.authority, 'fiscal.status': 'pending' }, $inc: { 'fiscal.attempts': 1 } },
        { returnDocument: 'after' },
      ).lean());
    if (!claimed) return (await OrderModel.findById(orderId, { fiscal: 1 }).lean())?.fiscal ?? null;
    try {
      const { invoiceNumber } = await a.submit(invoiceOf(claimed as unknown as PaidOrder));
      const done = await OrderModel.findByIdAndUpdate(
        orderId,
        { $set: { 'fiscal.status': 'sent', 'fiscal.invoiceNumber': invoiceNumber, 'fiscal.sentAt': new Date(), 'fiscal.lastError': null } },
        { returnDocument: 'after' },
      ).lean();
      return done?.fiscal ?? null;
    } catch (e) {
      const message = e instanceof FiscalError ? e.message : `Unexpected error: ${(e as Error).message}`;
      const failed = await OrderModel.findByIdAndUpdate(
        orderId,
        { $set: { 'fiscal.status': 'failed', 'fiscal.lastError': message.slice(0, 500) } },
        { returnDocument: 'after' },
      ).lean();
      return failed?.fiscal ?? null;
    }
  },

  /** A manager presses Retry on one bill. */
  async retry(orderId: string) {
    const o = await OrderModel.findById(orderId, { status: 1, fiscal: 1 }).lean();
    if (!o) throw notFound('Order');
    if (o.status !== 'paid') throw badRequest('NOT_PAID', 'Only a paid bill can be sent to the tax authority');
    if (o.fiscal?.status === 'sent') throw badRequest('ALREADY_SENT', 'This bill was already sent');
    return fiscalService.send(orderId);
  },

  /** Paid bills not yet accepted, newest first. A pending older than 2 minutes was cut off midway and counts as failed. */
  async unsent(limit = 100) {
    const rows = await OrderModel.find(
      { status: 'paid', 'fiscal.status': { $in: ['pending', 'failed'] } },
      { number: 1, total: 1, fiscal: 1, 'payment.paidAt': 1 },
    )
      .sort({ 'payment.paidAt': -1 })
      .limit(limit)
      .lean();
    return rows.map((o) => ({
      orderId: String(o._id),
      number: o.number,
      total: o.total,
      paidAt: o.payment?.paidAt ?? null,
      status: o.fiscal!.status,
      attempts: o.fiscal!.attempts,
      lastError: o.fiscal!.lastError,
    }));
  },

  /** Background retry: failed bills (and pendings stuck over 2 minutes), up to MAX_AUTO_ATTEMPTS each. */
  async retryDue() {
    const stuck = new Date(Date.now() - 2 * 60_000);
    await OrderModel.updateMany(
      { status: 'paid', 'fiscal.status': 'pending', updatedAt: { $lt: stuck } },
      { $set: { 'fiscal.status': 'failed', 'fiscal.lastError': 'Cut off before the authority answered' } },
    );
    const due = await OrderModel.find({ status: 'paid', 'fiscal.status': 'failed', 'fiscal.attempts': { $lt: MAX_AUTO_ATTEMPTS } }, { _id: 1 })
      .sort({ 'payment.paidAt': 1 })
      .limit(50)
      .lean();
    let sent = 0;
    for (const o of due) if ((await fiscalService.send(String(o._id)))?.status === 'sent') sent++;
    return { tried: due.length, sent };
  },
};
