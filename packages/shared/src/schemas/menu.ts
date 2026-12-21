import { z } from 'zod';
import { idSchema, localizedTextSchema, rupeesSchema } from './common.ts';

export const categorySchema = z.object({
  id: idSchema,
  name: localizedTextSchema,
  /** Stripe colour from the design system, e.g. #C9A227 */
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  /** Emoji shown on the category button, e.g. 🍛 */
  icon: z.string(),
  sortOrder: z.number().int(),
});

/** One choice inside an option group, e.g. "Half" (−200) or "Raita" (+80). */
export const optionChoiceSchema = z.object({
  /** Short stable key, unique inside the item, e.g. "half", "raita". */
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: localizedTextSchema,
  /** Added to the item price. Negative is allowed (Half = cheaper than the base Full price). */
  priceDelta: z.number().int(),
  emoji: z.string().optional(),
});

/**
 * A question asked before adding an item.
 *  - `one`:  pick exactly one (Size: Half / Full). The FIRST choice is the default.
 *  - `many`: pick any number, including none (Extras: Raita, Salad, Egg).
 */
export const optionGroupSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: localizedTextSchema,
  kind: z.enum(['one', 'many']),
  choices: z.array(optionChoiceSchema).min(1),
});

/**
 * One dish inside a deal (features.deals), e.g. "2 × Chicken Biryani" in "Family Deal".
 * The name comes from the server, so the order screen and kitchen can show it.
 */
export const dealItemSchema = z.object({
  menuItemId: idSchema,
  quantity: z.number().int().min(1).max(20),
  name: localizedTextSchema,
});
export const dealItemInputSchema = dealItemSchema.omit({ name: true });

export const menuItemSchema = z.object({
  id: idSchema,
  categoryId: idSchema,
  name: localizedTextSchema,
  /** Whole rupees, with the default choices (e.g. Full). */
  price: rupeesSchema,
  imageUrl: z.string().nullable(),
  /** Picture used when there is no photo. Research: simple drawings are read faster than photos by low-literacy staff. */
  emoji: z.string().nullable(),
  isAvailable: z.boolean(),
  /**
   * How many are left (pos.config.ts → features.inventory). null = not counted.
   * Taken when the dish is put on an order, given back when it is removed or cancelled.
   * At 0 the item shows as sold out.
   */
  stock: z.number().int().min(0).nullable(),
  optionGroups: z.array(optionGroupSchema),
  /** Empty for a normal dish. A deal is sold at its own price and lists the dishes in it. */
  dealItems: z.array(dealItemSchema),
});

export type Category = z.infer<typeof categorySchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
export type OptionGroup = z.infer<typeof optionGroupSchema>;
export type OptionChoice = z.infer<typeof optionChoiceSchema>;
export type DealItem = z.infer<typeof dealItemSchema>;
export type DealItemInput = z.infer<typeof dealItemInputSchema>;

/** Manager screens: create or change a category. */
export const categoryInputSchema = categorySchema.omit({ id: true }).extend({ sortOrder: z.number().int().default(0) });
export const categoryPatchSchema = categorySchema.omit({ id: true }).partial();

const uniqueIds = (list: { id: string }[]) => new Set(list.map((x) => x.id)).size === list.length;

/** Manager screens: create or change a menu item. Prices are whole rupees. */
export const menuItemInputSchema = menuItemSchema
  .omit({ id: true })
  .extend({
    imageUrl: z.string().max(500).nullable().default(null),
    emoji: z.string().max(16).nullable().default(null),
    isAvailable: z.boolean().default(true),
    stock: z.number().int().min(0).max(100_000).nullable().default(null),
    dealItems: z.array(dealItemInputSchema).max(20).default([]),
    optionGroups: z.array(optionGroupSchema).max(10).default([]),
    sortOrder: z.number().int().default(0),
  })
  .refine((i) => uniqueIds(i.optionGroups), { message: 'Two option groups have the same id', path: ['optionGroups'] })
  .refine((i) => i.optionGroups.every((g) => uniqueIds(g.choices)), { message: 'Two choices in one group have the same id', path: ['optionGroups'] });

export const menuItemPatchSchema = menuItemSchema
  .omit({ id: true })
  .extend({ sortOrder: z.number().int(), dealItems: z.array(dealItemInputSchema).max(20) })
  .partial();

export const availabilitySchema = z.object({ isAvailable: z.boolean() });

/** Set the count (e.g. "20 biryani cooked today"), add to it, or stop counting (null). */
export const stockInputSchema = z.union([
  z.object({ set: z.number().int().min(0).max(100_000).nullable() }),
  z.object({ add: z.number().int().min(-100_000).max(100_000) }),
]);
export type StockInput = z.infer<typeof stockInputSchema>;

export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type MenuItemInput = z.infer<typeof menuItemInputSchema>;
export type MenuItemPatch = z.infer<typeof menuItemPatchSchema>;

/**
 * Menu photo import (manager): the rows the manager checked on the review screen, saved in one go.
 *  - newCategories: groups made from the menu's headings. Rows point at them by `key`.
 *  - add: new dishes, each in an existing group (categoryId) or a new one (categoryKey).
 *  - updatePrices: dishes already on the menu that get the price from the photo.
 */
const importNewItemSchema = z
  .object({
    name: localizedTextSchema,
    price: rupeesSchema.max(1_000_000),
    categoryId: idSchema.optional(),
    categoryKey: z.string().min(1).max(40).optional(),
  })
  .refine((i) => Boolean(i.categoryId) !== Boolean(i.categoryKey), { message: 'Pick one group for each dish', path: ['categoryId'] });

export const menuImportSchema = z
  .object({
    newCategories: z.array(z.object({ key: z.string().min(1).max(40), name: localizedTextSchema })).max(30).default([]),
    add: z.array(importNewItemSchema).max(300).default([]),
    updatePrices: z.array(z.object({ id: idSchema, price: rupeesSchema.max(1_000_000) })).max(300).default([]),
  })
  .refine((b) => b.add.length + b.updatePrices.length > 0, { message: 'Nothing to save', path: ['add'] })
  .refine((b) => uniqueIds(b.newCategories.map((c) => ({ id: c.key }))), { message: 'Two new groups have the same key', path: ['newCategories'] })
  .refine((b) => uniqueIds(b.updatePrices), { message: 'A dish is listed twice', path: ['updatePrices'] });
/** What the manager screen sends. */
export type MenuImport = z.input<typeof menuImportSchema>;
/** After defaults (what the server works with). */
export type MenuImportInput = z.output<typeof menuImportSchema>;

export const menuImportResultSchema = z.object({ added: z.number().int(), updated: z.number().int(), categoriesAdded: z.number().int() });
export type MenuImportResult = z.infer<typeof menuImportResultSchema>;
