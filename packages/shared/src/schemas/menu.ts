import { z } from 'zod';
import { idSchema, localizedTextSchema, rupeesSchema } from './common.ts';

export const categorySchema = z.object({
  id: idSchema,
  name: localizedTextSchema,
  /** Stripe colour from the design system, e.g. #C9A227 */
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string(),
  sortOrder: z.number().int(),
});

export const menuItemSchema = z.object({
  id: idSchema,
  categoryId: idSchema,
  name: localizedTextSchema,
  price: rupeesSchema,
  imageUrl: z.string().nullable(),
  isAvailable: z.boolean(),
});

export type Category = z.infer<typeof categorySchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
