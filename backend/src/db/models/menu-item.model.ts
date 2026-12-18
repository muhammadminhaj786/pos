import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedTextSchema } from './localized-text.ts';

const optionChoiceSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: localizedTextSchema, required: true },
    /** Added to the item price; negative allowed (Half). */
    priceDelta: { type: Number, required: true, default: 0, validate: Number.isInteger },
    emoji: String,
  },
  { _id: false },
);

/** "one" = pick exactly one (first is default), "many" = pick any. See @pos/shared priceItem(). */
const optionGroupSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: localizedTextSchema, required: true },
    kind: { type: String, enum: ['one', 'many'], required: true },
    choices: { type: [optionChoiceSchema], required: true },
  },
  { _id: false },
);

/** A dish inside a deal (features.deals). Names are looked up when the menu is read. */
const dealItemSchema = new Schema(
  {
    menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const menuItemSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: localizedTextSchema, required: true },
    /** Whole rupees. */
    price: { type: Number, required: true, min: 0, validate: Number.isInteger },
    imageUrl: { type: String, default: null },
    emoji: { type: String, default: null },
    optionGroups: { type: [optionGroupSchema], default: [] },
    /** Non-empty = this item is a deal made of these dishes. */
    dealItems: { type: [dealItemSchema], default: [] },
    isAvailable: { type: Boolean, default: true },
    /** Count left (features.inventory). null = not counted. Changed only with atomic $inc. */
    stock: { type: Number, default: null, min: 0, validate: (v: unknown) => v === null || Number.isInteger(v) },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);
menuItemSchema.index({ categoryId: 1, sortOrder: 1 });

export type MenuItem = InferSchemaType<typeof menuItemSchema>;
export const MenuItemModel = model('MenuItem', menuItemSchema);
