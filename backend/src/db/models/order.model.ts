import { Schema, model, type InferSchemaType } from 'mongoose';
import { localizedTextSchema } from './localized-text.ts';

/**
 * Lines and payment are EMBEDDED in the order document.
 * One order = one document, so every write is atomic without multi-document transactions.
 */
/** Snapshot of a chosen option (Half, + Raita) at order time. */
const lineChoiceSchema = new Schema(
  {
    groupId: { type: String, required: true },
    id: { type: String, required: true },
    name: { type: localizedTextSchema, required: true },
    priceDelta: { type: Number, required: true },
  },
  { _id: false },
);

const orderLineSchema = new Schema({
  menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  /** Snapshot of name + price at order time, so later menu edits don't change old bills. */
  name: { type: localizedTextSchema, required: true },
  /** Item price + option deltas, for one unit. */
  unitPrice: { type: Number, required: true },
  choices: { type: [lineChoiceSchema], default: [] },
  quantity: { type: Number, required: true, min: 1 },
  note: String,
  voidedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
});

const paymentSchema = new Schema(
  {
    method: { type: String, enum: ['cash', 'card', 'wallet'], required: true },
    amount: { type: Number, required: true },
    received: { type: Number, required: true },
    change: { type: Number, required: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff' },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    /** Human-friendly bill number (#0128), from the counters collection. */
    number: { type: Number, required: true, unique: true },
    type: { type: String, enum: ['dine_in', 'takeaway', 'delivery'], required: true },
    tableNo: Number,
    status: { type: String, enum: ['open', 'sent', 'paid', 'void'], default: 'open', required: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff' },
    lines: { type: [orderLineSchema], default: [] },
    total: { type: Number, required: true, default: 0 },
    payment: { type: paymentSchema, default: null },
  },
  { timestamps: true },
);
orderSchema.index({ status: 1, tableNo: 1 });
orderSchema.index({ createdAt: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const OrderModel = model('Order', orderSchema);
