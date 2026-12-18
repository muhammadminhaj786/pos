import { Schema, model, type InferSchemaType } from 'mongoose';

/** A delivery customer, found again by phone number. Also holds the udhar (credit) balance. */
const customerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** Digits only, Pakistani form (03001234567). See normalizePhone in @pos/shared. */
    phone: { type: String, required: true, unique: true },
    address: String,
    notes: String,
    /** Udhar: rupees this customer owes the restaurant. Only changes through the credit ledger. */
    balance: { type: Number, default: 0 },
    /** Udhar: most this customer may owe. 0 = no credit allowed. */
    creditLimit: { type: Number, default: 0 },
    lastOrderAt: Date,
  },
  { timestamps: true },
);
customerSchema.index({ name: 1 });

export type Customer = InferSchemaType<typeof customerSchema>;
export const CustomerModel = model('Customer', customerSchema);
