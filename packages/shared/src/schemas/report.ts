import { z } from 'zod';
import { rupeesSchema } from './common.ts';

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

/** One business day (`date`), or a span of them (`from` … `to`, both included). No dates = today. */
export const reportQuerySchema = z
  .object({ date: dateSchema.optional(), from: dateSchema.optional(), to: dateSchema.optional() })
  .refine((q) => !(q.from || q.to) || (q.from && q.to && q.from <= q.to), { message: 'Give both from and to, from first' });

/** Closing the day: the cash counted in the drawer. Opening cash = the float that was in it at the start. */
export const dayCloseInputSchema = z.object({
  date: dateSchema.optional(),
  openingCash: rupeesSchema.default(0),
  countedCash: rupeesSchema,
  note: z.string().trim().max(500).optional(),
  /** Close even though some orders are still not paid. */
  closeWithOpenOrders: z.boolean().default(false),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;
export type DayCloseInput = z.input<typeof dayCloseInputSchema>;
