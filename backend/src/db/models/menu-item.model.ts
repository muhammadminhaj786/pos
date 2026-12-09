import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedTextSchema } from './localized-text.ts';

const menuItemSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: localizedTextSchema, required: true },
    /** Whole rupees. */
    price: { type: Number, required: true, min: 0, validate: Number.isInteger },
    imageUrl: { type: String, default: null },
    isAvailable: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);
menuItemSchema.index({ categoryId: 1, sortOrder: 1 });

export type MenuItem = InferSchemaType<typeof menuItemSchema>;
export const MenuItemModel = model('MenuItem', menuItemSchema);
