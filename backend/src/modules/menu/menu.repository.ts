import type { Types } from 'mongoose';
import type { Category, MenuItem } from '@pos/shared/schemas';
import { CategoryModel, MenuItemModel } from '../../db/models/index.ts';
import type { Category as CategoryDoc, MenuItem as MenuItemDoc } from '../../db/models/index.ts';

type WithId<T> = T & { _id: Types.ObjectId };

// DB document → API shape. Keeps Mongo details (_id, ObjectId, __v) out of responses.
const toCategory = (d: WithId<CategoryDoc>): Category => ({
  id: String(d._id),
  name: d.name,
  color: d.color,
  icon: d.icon,
  sortOrder: d.sortOrder,
});

const toMenuItem = (d: WithId<MenuItemDoc>): MenuItem => ({
  id: String(d._id),
  categoryId: String(d.categoryId),
  name: d.name,
  price: d.price,
  imageUrl: d.imageUrl ?? null,
  emoji: d.emoji ?? null,
  isAvailable: d.isAvailable,
  optionGroups: d.optionGroups.map((g) => ({
    id: g.id,
    name: g.name,
    kind: g.kind,
    choices: g.choices.map((c) => ({ id: c.id, name: c.name, priceDelta: c.priceDelta, ...(c.emoji ? { emoji: c.emoji } : {}) })),
  })),
});

/** Only place that talks to MongoDB for menus. */
export const menuRepository = {
  listCategories: async () => (await CategoryModel.find().sort({ sortOrder: 1 }).lean()).map(toCategory),

  listItems: async (categoryId?: string) =>
    (await MenuItemModel.find(categoryId ? { categoryId } : {}).sort({ sortOrder: 1 }).lean()).map(toMenuItem),

  /** For the orders service: price, options and name snapshot. */
  findItemsByIds: async (ids: string[]) => (await MenuItemModel.find({ _id: { $in: ids } }).lean()).map(toMenuItem),
};
