import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Udhar ledger: one row per change to a customer's balance. Never edited or deleted, so the
 * customer's balance can always be explained line by line.
 *   sale    +amount  a bill was put on udhar
 *   payment −amount  the customer paid some back
 *   adjust  ±amount  a manager corrected it (with a note)
 */
const creditEntrySchema = new Schema(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    kind: { type: String, enum: ['sale', 'payment', 'adjust'], required: true },
    amount: { type: Number, required: true, validate: Number.isInteger },
    balanceAfter: { type: Number, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    orderNumber: Number,
    /** How a payment came in. Cash payments count in the drawer at day close. */
    method: { type: String, enum: ['cash', 'card', 'bank', 'wallet'] },
    note: String,
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff' },
    staffName: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
creditEntrySchema.index({ customerId: 1, createdAt: -1 });
creditEntrySchema.index({ kind: 1, createdAt: 1 });

export type CreditEntry = InferSchemaType<typeof creditEntrySchema>;
export const CreditEntryModel = model('CreditEntry', creditEntrySchema);
