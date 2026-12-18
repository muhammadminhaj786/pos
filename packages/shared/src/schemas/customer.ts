import { z } from 'zod';

/**
 * Pakistani phone numbers in one form, so "0300-1234567", "+92 300 1234567" and "923001234567"
 * are the same customer. Keeps digits only and turns a leading 92 into 0.
 */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(2);
  if (d.startsWith('92') && d.length === 12) d = `0${d.slice(2)}`;
  return d;
}

export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\d{7,13}$/, 'Phone number looks wrong'));

/** Who a delivery goes to. Also the person an udhar (credit) balance belongs to. */
export const customerInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: phoneSchema,
  address: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const customerSearchSchema = z.object({
  /** Start of a phone number, or part of a name. */
  q: z.string().trim().min(2).max(40),
});

export type CustomerInput = z.infer<typeof customerInputSchema>;
