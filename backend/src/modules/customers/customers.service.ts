import type { CustomerInput } from '@pos/shared/schemas';
import { CustomerModel } from '../../db/models/index.ts';
import { notFound } from '../../lib/errors.ts';

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const customersService = {
  /** Phone starts with the digits typed, or the name contains the text. Most recent first. */
  async search(q: string) {
    const digits = q.replace(/\D/g, '');
    const or: Record<string, unknown>[] = [{ name: { $regex: escapeRegex(q), $options: 'i' } }];
    if (digits.length >= 2) or.push({ phone: { $regex: `^${digits.startsWith('92') ? `0${digits.slice(2)}` : digits}` } });
    const docs = await CustomerModel.find({ $or: or }).sort({ lastOrderAt: -1, updatedAt: -1 }).limit(10);
    return docs.map((d) => d.toJSON());
  },

  async get(id: string) {
    const doc = await CustomerModel.findById(id);
    if (!doc) throw notFound('Customer');
    return doc.toJSON();
  },

  /** Same phone = same customer: name and address are updated to the latest ones given. */
  async upsert(input: CustomerInput, touchOrder = false) {
    const doc = await CustomerModel.findOneAndUpdate(
      { phone: input.phone },
      {
        $set: {
          name: input.name,
          ...(input.address !== undefined && { address: input.address }),
          ...(input.notes !== undefined && { notes: input.notes }),
          ...(touchOrder && { lastOrderAt: new Date() }),
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
    return doc;
  },
};
