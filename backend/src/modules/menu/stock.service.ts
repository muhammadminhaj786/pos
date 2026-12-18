import { isFeatureEnabled } from '@pos/shared/config';
import type { StockInput } from '@pos/shared/schemas';
import { MenuItemModel } from '../../db/models/index.ts';
import { conflict, notFound } from '../../lib/errors.ts';
import { menuRepository } from './menu.repository.ts';

type Part = { menuItemId: unknown; quantity: number };
/** An order line. A deal also uses up the dishes inside it (per deal × number of deals). */
type Want = Part & { dealItems?: Part[] | null };

/** Adds up quantities per item, so two lines of the same dish (or a dish and a deal holding it) are checked as one. */
function perItem(lines: Want[]) {
  const total = new Map<string, number>();
  const add = (id: unknown, q: number) => {
    if (id) total.set(String(id), (total.get(String(id)) ?? 0) + q); // open items have no menu item
  };
  for (const l of lines) {
    add(l.menuItemId, l.quantity);
    for (const d of l.dealItems ?? []) add(d.menuItemId, d.quantity * l.quantity);
  }
  return [...total];
}

/**
 * Stock counts (pos.config.ts → features.inventory). Items with stock = null are not counted.
 *
 * Each change is one atomic `$inc` with a `stock >= quantity` guard, so two tablets can never
 * both sell the last plate. Taking several items is all-or-nothing: if one is short, the ones
 * already taken are given back.
 */
export const stockService = {
  enabled: () => isFeatureEnabled('inventory'),

  /** Takes stock for dishes being put on an order. Throws OUT_OF_STOCK (409) when one is short. */
  async take(lines: Want[]) {
    if (!this.enabled()) return;
    const taken: Part[] = [];
    for (const [menuItemId, quantity] of perItem(lines)) {
      const ok = await MenuItemModel.updateOne({ _id: menuItemId, stock: { $ne: null, $gte: quantity } }, { $inc: { stock: -quantity } });
      if (ok.modifiedCount === 1) {
        taken.push({ menuItemId, quantity });
        continue;
      }
      const item = await MenuItemModel.findById(menuItemId, { stock: 1, name: 1 }).lean();
      if (!item || item.stock === null || item.stock === undefined) continue; // not counted
      await this.giveBack(taken);
      throw conflict('OUT_OF_STOCK', `Only ${item.stock} ${item.name.en} left`);
    }
  },

  /** Puts stock back for dishes taken off an order or cancelled. */
  async giveBack(lines: Want[]) {
    if (!this.enabled()) return;
    for (const [menuItemId, quantity] of perItem(lines)) {
      await MenuItemModel.updateOne({ _id: menuItemId, stock: { $ne: null } }, { $inc: { stock: quantity } });
    }
  },

  /** Manager or kitchen: "20 cooked today" (set), "+10 more" (add), or stop counting (set null). */
  async change(id: string, input: StockInput) {
    if ('set' in input) return menuRepository.updateItem(id, { stock: input.set });
    const filter = input.add < 0 ? { _id: id, stock: { $gte: -input.add } } : { _id: id, stock: { $ne: null } };
    const res = await MenuItemModel.updateOne(filter, { $inc: { stock: input.add } });
    if (res.matchedCount === 0) {
      const item = await MenuItemModel.findById(id, { stock: 1 }).lean();
      if (!item) throw notFound('Menu item');
      throw conflict('STOCK_NOT_COUNTED', item.stock === null ? 'This item is not counted; set a number first' : `Only ${item.stock} left`);
    }
    const [item] = await menuRepository.findItemsByIds([id]);
    return item!;
  },
};
