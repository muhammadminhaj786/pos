import type { Types } from 'mongoose';
import { isFeatureEnabled } from '@pos/shared/config';
import type { LocalizedText } from '@pos/shared/i18n';
import type { Category, CategoryInput, DealItemInput, MenuItem, MenuItemInput, MenuItemPatch } from '@pos/shared/schemas';
import { CategoryModel, MenuItemModel } from '../../db/models/index.ts';
import type { Category as CategoryDoc, MenuItem as MenuItemDoc } from '../../db/models/index.ts';
import { badRequest, conflict, notFound } from '../../lib/errors.ts';

type WithId<T> = T & { _id: Types.ObjectId };

// DB document → API shape. Keeps Mongo details (_id, ObjectId, __v) out of responses.
const toCategory = (d: WithId<CategoryDoc>): Category => ({
  id: String(d._id),
  name: d.name,
  color: d.color,
  icon: d.icon,
  sortOrder: d.sortOrder,
});

type Names = Map<string, LocalizedText>;

/** Names of the dishes inside deals, in one query. */
async function dealNames(docs: WithId<MenuItemDoc>[], known: WithId<MenuItemDoc>[] = docs): Promise<Names> {
  const names: Names = new Map(known.map((d) => [String(d._id), d.name]));
  const missing = [...new Set(docs.flatMap((d) => (d.dealItems ?? []).map((x) => String(x.menuItemId))))].filter((id) => !names.has(id));
  if (missing.length) for (const d of await MenuItemModel.find({ _id: { $in: missing } }, { name: 1 }).lean()) names.set(String(d._id), d.name);
  return names;
}

async function toMenuItems(docs: WithId<MenuItemDoc>[]) {
  const names = await dealNames(docs);
  return docs.map((d) => toMenuItem(d, names));
}

/** A deal is made of normal dishes (no deal inside a deal), and only when features.deals is on. */
async function checkDeal(dealItems: DealItemInput[] | undefined, selfId?: string) {
  if (!dealItems?.length) return;
  if (!isFeatureEnabled('deals')) throw badRequest('FEATURE_DISABLED', '"deals" is turned off for this restaurant');
  const ids = dealItems.map((x) => x.menuItemId);
  if (selfId && ids.includes(selfId)) throw badRequest('BAD_DEAL', 'A deal cannot contain itself');
  if (new Set(ids).size !== ids.length) throw badRequest('BAD_DEAL', 'A dish is listed twice in the deal');
  const parts = await MenuItemModel.find({ _id: { $in: ids } }, { dealItems: 1 }).lean();
  if (parts.length !== ids.length) throw notFound('Menu item in the deal');
  if (parts.some((p) => p.dealItems?.length)) throw badRequest('BAD_DEAL', 'A deal cannot contain another deal');
}

const toMenuItem = (d: WithId<MenuItemDoc>, names: Names): MenuItem => ({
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
  dealItems: (d.dealItems ?? []).map((x) => ({
    menuItemId: String(x.menuItemId),
    quantity: x.quantity,
    name: names.get(String(x.menuItemId)) ?? { en: '(removed)' },
  })),
});

/** Only place that talks to MongoDB for menus. */
export const menuRepository = {
  listCategories: async () => (await CategoryModel.find().sort({ sortOrder: 1 }).lean()).map(toCategory),

  listItems: async (categoryId?: string) =>
    toMenuItems(await MenuItemModel.find(categoryId ? { categoryId } : {}).sort({ sortOrder: 1 }).lean()),

  /** For the orders service: price, options and name snapshot. */
  findItemsByIds: async (ids: string[]) => toMenuItems(await MenuItemModel.find({ _id: { $in: ids } }).lean()),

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
    await checkDeal(input.dealItems);
    const doc = await MenuItemModel.create(input);
    return (await toMenuItems([doc.toObject()]))[0]!;
  },

  async updateItem(id: string, patch: MenuItemPatch) {
    if (patch.categoryId && !(await CategoryModel.exists({ _id: patch.categoryId }))) throw notFound('Category');
    await checkDeal(patch.dealItems, id);
    // A dish that is inside a deal cannot become a deal itself.
    if (patch.dealItems?.length && (await MenuItemModel.exists({ 'dealItems.menuItemId': id }))) {
      throw badRequest('BAD_DEAL', 'This dish is part of another deal');
    }
    const doc = await MenuItemModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: 'after', runValidators: true }).lean();
    if (!doc) throw notFound('Menu item');
    return (await toMenuItems([doc]))[0]!;
  },

  /** Old bills keep their own copy of the name and price, so deleting an item never changes them. */
  async deleteItem(id: string) {
    if (await MenuItemModel.exists({ 'dealItems.menuItemId': id })) throw conflict('IN_A_DEAL', 'Take this dish out of its deals first');
    const doc = await MenuItemModel.findByIdAndDelete(id);
    if (!doc) throw notFound('Menu item');
    return { ok: true };
  },
};
