import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedTextSchema } from './localized-text.ts';

const categorySchema = new Schema(
  {
    name: { type: localizedTextSchema, required: true },
    color: { type: String, required: true, match: /^#[0-9A-Fa-f]{6}$/ },
    icon: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type Category = InferSchemaType<typeof categorySchema>;
export const CategoryModel = model('Category', categorySchema);
