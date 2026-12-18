import type { Types } from 'mongoose';
import type { Category, CategoryInput, MenuItem, MenuItemInput, MenuItemPatch } from '@pos/shared/schemas';
import { CategoryModel, MenuItemModel } from '../../db/models/index.ts';
import type { Category as CategoryDoc, MenuItem as MenuItemDoc } from '../../db/models/index.ts';
import { conflict, notFound } from '../../lib/errors.ts';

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
  stock: d.stock ?? null,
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

  // ── Manager screens ───────────────────────────────────────
  async createCategory(input: CategoryInput) {
    const doc = await CategoryModel.create(input);
    return toCategory(doc.toObject());
  },

  async updateCategory(id: string, patch: Partial<CategoryInput>) {
    const doc = await CategoryModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: 'after', runValidators: true }).lean();
    if (!doc) throw notFound('Category');
    return toCategory(doc);
  },

  /** Only an empty category can go: move or delete its items first. */
  async deleteCategory(id: string) {
    if (await MenuItemModel.exists({ categoryId: id })) throw conflict('CATEGORY_NOT_EMPTY', 'Move or delete the items in this category first');
    const doc = await CategoryModel.findByIdAndDelete(id);
    if (!doc) throw notFound('Category');
    return { ok: true };
  },

  async createItem(input: MenuItemInput) {
    if (!(await CategoryModel.exists({ _id: input.categoryId }))) throw notFound('Category');
    const doc = await MenuItemModel.create(input);
    return toMenuItem(doc.toObject());
  },

  async updateItem(id: string, patch: MenuItemPatch) {
    if (patch.categoryId && !(await CategoryModel.exists({ _id: patch.categoryId }))) throw notFound('Category');
    const doc = await MenuItemModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: 'after', runValidators: true }).lean();
    if (!doc) throw notFound('Menu item');
    return toMenuItem(doc);
  },

  /** Old bills keep their own copy of the name and price, so deleting an item never changes them. */
  async deleteItem(id: string) {
    const doc = await MenuItemModel.findByIdAndDelete(id);
    if (!doc) throw notFound('Menu item');
    return { ok: true };
  },
};
