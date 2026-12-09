import { z } from 'zod';

/** MongoDB ObjectId as a 24-character hex string. */
export const idSchema = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');
export const rupeesSchema = z.number().int().nonnegative();

export const localizedTextSchema = z
  .object({
    en: z.string().min(1),
    ur: z.string().optional(),
    bal: z.string().optional(),
    ps: z.string().optional(),
    pnb: z.string().optional(),
  });
