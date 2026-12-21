import type { Types } from 'mongoose';
import type { CreditAdjust, CreditPayment } from '@pos/shared/schemas';
import { CreditEntryModel, CustomerModel, StaffModel } from '../../db/models/index.ts';
import { badRequest, conflict, notFound } from '../../lib/errors.ts';
import type { SessionStaff } from '../../lib/session.ts';

type Id = string | Types.ObjectId;

const staffName = async (id?: Id) => (id ? ((await StaffModel.findById(id, { name: 1 }).lean())?.name ?? undefined) : undefined);

function toApiEntry(d: InstanceType<typeof CreditEntryModel>) {
  const j = d.toJSON() as Record<string, unknown>;
  return j;
}

/**
 * Udhar balances (features.creditUdhar). The balance only moves with an atomic $inc, and
 * every move writes a ledger row with the balance after it.
 */
export const creditService = {
  /**
   * A bill goes on the customer's account. Refused (CREDIT_LIMIT, 409) if it would take them
   * past their limit. Returns a function that undoes it, for when the payment then fails.
   */
  async charge(customerId: Id, amount: number, order: { id: Id; number: number }, staffId?: Id) {
    const after = await CustomerModel.findOneAndUpdate(
      { _id: customerId, $expr: { $lte: [{ $add: ['$balance', amount] }, '$creditLimit'] } },
      { $inc: { balance: amount } },
      { returnDocument: 'after' },
    );
    if (!after) {
      const c = await CustomerModel.findById(customerId, { balance: 1, creditLimit: 1 }).lean();
      if (!c) throw notFound('Customer');
      if (!c.creditLimit) throw conflict('NO_CREDIT', 'This customer has no udhar allowed. A manager can set a limit');
      throw conflict('CREDIT_LIMIT', `Udhar limit Rs ${c.creditLimit}; already owes Rs ${c.balance}`);
    }
    return {
      /** The order is saved as paid: write the ledger row. */
      commit: async () => {
        await CreditEntryModel.create({
          customerId,
          kind: 'sale',
          amount,
          balanceAfter: after.balance,
          orderId: order.id,
          orderNumber: order.number,
          staffId,
          staffName: await staffName(staffId),
        });
      },
      /** The order could not be saved as paid: take the amount off again. */
      undo: async () => {
        await CustomerModel.updateOne({ _id: customerId }, { $inc: { balance: -amount } });
      },
    };
  },

  /** The customer pays back some of what they owe. Cannot pay back more than they owe. */
  async receive(customerId: string, input: CreditPayment, staff: SessionStaff) {
    const after = await CustomerModel.findOneAndUpdate(
      { _id: customerId, balance: { $gte: input.amount } },
      { $inc: { balance: -input.amount } },
      { returnDocument: 'after' },
    );
    if (!after) {
      const c = await CustomerModel.findById(customerId, { balance: 1 }).lean();
      if (!c) throw notFound('Customer');
      throw badRequest('MORE_THAN_OWED', `Customer owes only Rs ${c.balance}`);
    }
    const entry = await CreditEntryModel.create({
      customerId,
      kind: 'payment',
      amount: -input.amount,
      balanceAfter: after.balance,
      method: input.method,
      note: input.note,
      staffId: staff.id,
      staffName: staff.name,
    });
    return { customer: after.toJSON(), entry: toApiEntry(entry) };
  },

  /** Manager: a correction by hand, always with a note. */
  async adjust(customerId: string, input: CreditAdjust, staff: SessionStaff) {
    const filter = input.amount < 0 ? { _id: customerId, balance: { $gte: -input.amount } } : { _id: customerId };
    const after = await CustomerModel.findOneAndUpdate(filter, { $inc: { balance: input.amount } }, { returnDocument: 'after' });
    if (!after) {
      if (!(await CustomerModel.exists({ _id: customerId }))) throw notFound('Customer');
      throw badRequest('MORE_THAN_OWED', 'Balance cannot go below zero');
    }
    const entry = await CreditEntryModel.create({
      customerId,
      kind: 'adjust',
      amount: input.amount,
      balanceAfter: after.balance,
      note: input.note,
      staffId: staff.id,
      staffName: staff.name,
    });
    return { customer: after.toJSON(), entry: toApiEntry(entry) };
  },

  async setLimit(customerId: string, creditLimit: number) {
    const doc = await CustomerModel.findByIdAndUpdate(customerId, { $set: { creditLimit } }, { returnDocument: 'after' });
    if (!doc) throw notFound('Customer');
    return doc.toJSON();
  },

  /** Customers who owe something or may take udhar, biggest balance first. */
  async accounts() {
    const docs = await CustomerModel.find({ $or: [{ balance: { $gt: 0 } }, { creditLimit: { $gt: 0 } }] }).sort({ balance: -1, name: 1 }).limit(500);
    const list = docs.map((d) => d.toJSON());
    return { totalOwed: list.reduce((s, c) => s + (c.balance ?? 0), 0), customers: list };
  },

  async ledger(customerId: string, limit = 100) {
    const customer = await CustomerModel.findById(customerId);
    if (!customer) throw notFound('Customer');
    const entries = await CreditEntryModel.find({ customerId }).sort({ createdAt: -1 }).limit(limit);
    return { customer: customer.toJSON(), entries: entries.map(toApiEntry) };
  },

  /** Udhar paid back between two moments, per method. Cash goes in the drawer count at day close. */
  async collected(from: Date, to: Date) {
    const rows = await CreditEntryModel.aggregate<{ _id: 'cash' | 'card' | 'bank' | 'wallet'; amount: number; count: number }>([
      { $match: { kind: 'payment', createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: '$method', amount: { $sum: { $multiply: ['$amount', -1] } }, count: { $sum: 1 } } },
    ]);
    const out = { cash: { count: 0, amount: 0 }, card: { count: 0, amount: 0 }, bank: { count: 0, amount: 0 }, wallet: { count: 0, amount: 0 } };
    for (const r of rows) out[r._id] = { count: r.count, amount: r.amount };
    return out;
  },
};
