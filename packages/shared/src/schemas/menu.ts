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
  optionGroups: z.array(optionGroupSchema),
});

export type Category = z.infer<typeof categorySchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
export type OptionGroup = z.infer<typeof optionGroupSchema>;
export type OptionChoice = z.infer<typeof optionChoiceSchema>;
