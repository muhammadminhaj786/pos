import { z } from 'zod';
import { rupeesSchema } from './common.ts';

/**
 * Udhar (pay later), pos.config.ts → features.creditUdhar.
 * A customer's balance is what they owe. It goes up when a bill is put on udhar
 * and down when they pay some of it back. Every change is one ledger entry.
 */
export const creditEntryKindSchema = z.enum(['sale', 'payment', 'adjust']);

/** The customer pays back some or all of what they owe. */
export const creditPaymentSchema = z.object({
  amount: rupeesSchema.min(1),
  method: z.enum(['cash', 'card', 'bank', 'wallet']),
  note: z.string().trim().max(200).optional(),
});

/** Manager: how much this customer may owe at most. 0 = no udhar. */
export const creditLimitSchema = z.object({ creditLimit: rupeesSchema.max(10_000_000) });

/** Manager: correct a balance by hand (a mistake, a write-off). Positive = owes more. */
export const creditAdjustSchema = z.object({
  amount: z.number().int().min(-10_000_000).max(10_000_000).refine((n) => n !== 0, 'Amount cannot be 0'),
  note: z.string().trim().min(2).max(200),
});

export type CreditEntryKind = z.infer<typeof creditEntryKindSchema>;
export type CreditPayment = z.infer<typeof creditPaymentSchema>;
export type CreditLimit = z.infer<typeof creditLimitSchema>;
export type CreditAdjust = z.infer<typeof creditAdjustSchema>;
