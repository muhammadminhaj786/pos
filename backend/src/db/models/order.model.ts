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

/** Snapshot of a dish inside a deal, per ONE deal (2 deals × 2 biryani = 4 for the kitchen). */
const lineDealItemSchema = new Schema(
  {
    menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: localizedTextSchema, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderLineSchema = new Schema({
  /** Missing on an open item (typed name and price, not from the menu). */
  menuItemId: { type: Schema.Types.ObjectId, ref: 'MenuItem' },
  /** Open item (features.openItem): the manager who allowed it. */
  openItemBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
  /** Snapshot of name + price at order time, so later menu edits don't change old bills. */
  name: { type: localizedTextSchema, required: true },
  /** Item price + option deltas, for one unit. */
  unitPrice: { type: Number, required: true },
  choices: { type: [lineChoiceSchema], default: [] },
  dealItems: { type: [lineDealItemSchema], default: [] },
  quantity: { type: Number, required: true, min: 1 },
  note: String,
  /** new → sent (kitchen has it) → ready (kitchen done). void = removed after it was sent. */
  status: { type: String, enum: ['new', 'sent', 'ready', 'void'], default: 'new', required: true },
  addedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
  sentAt: Date,
  readyAt: Date,
  /** The waiter took the ready dish to the table (clears the "food ready" badge). */
  servedAt: Date,
  /** Removing sent food: who allowed it (a manager when managerPinForVoid is on), when and why. */
  voidedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
  voidedAt: Date,
  voidReason: String,
});

const paymentSchema = new Schema(
  {
    method: { type: String, enum: ['cash', 'card', 'bank', 'wallet', 'credit'], required: true },
    amount: { type: Number, required: true },
    received: { type: Number, required: true },
    change: { type: Number, required: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff' },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

/** Snapshot of the customer at order time (the rider needs the address as it was given). */
const orderCustomerSchema = new Schema(
  { name: { type: String, required: true }, phone: { type: String, required: true }, address: String },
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
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },
    customer: { type: orderCustomerSchema, default: null },
    lines: { type: [orderLineSchema], default: [] },
    /** Lines that are not void. total = subtotal − discount + tax (see orderTotals in @pos/shared). */
    subtotal: { type: Number, required: true, default: 0 },
    total: { type: Number, required: true, default: 0 },
    /** Sales tax in rupees (pos.config.ts → tax.percent), kept in step by refresh. */
    tax: { type: Number, default: 0 },
    /**
     * Tax authority invoice (features.taxIntegration). Set when the bill is paid.
     * pending → being sent, sent → invoiceNumber is printed on the bill, failed → retried later.
     */
    fiscal: {
      type: new Schema(
        {
          authority: { type: String, required: true },
          status: { type: String, enum: ['pending', 'sent', 'failed'], required: true },
          invoiceNumber: { type: String, default: null },
          attempts: { type: Number, default: 0 },
          lastError: { type: String, default: null },
          sentAt: { type: Date, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
    /** The table asked for the bill (blue on the tables screen). */
    billRequestedAt: { type: Date, default: null },
    /** Whole order cancelled before payment. */
    voidedBy: { type: Schema.Types.ObjectId, ref: 'Staff' },
    voidedAt: Date,
    voidReason: String,
    /**
     * Set to the table number while a dine-in order is open, removed when paid or cancelled.
     * A unique index on it means one table can never have two open orders, even if two tablets try at once.
     */
    tableLock: { type: Number, default: undefined },
    payment: { type: paymentSchema, default: null },
    /**
     * Offline mode: ids of the rounds a tablet saved without internet and sent later.
     * A round whose id is already here is not added again (no double orders after a resend).
     */
    offlineRefs: { type: [String], default: undefined },
    /** Offline mode: the order was first saved on a tablet without internet at this time. */
    takenOfflineAt: { type: Date, default: undefined },
    /** Money off the whole bill, approved by a manager. `amount` is the rupees taken off (kept in step by refresh). */
    discount: {
      type: new Schema(
        {
          kind: { type: String, enum: ['percent', 'amount'], required: true },
          value: { type: Number, required: true },
          amount: { type: Number, required: true, default: 0 },
          reason: { type: String, required: true },
          approvedBy: { type: Schema.Types.ObjectId, ref: 'Staff', required: true },
          approvedByName: String,
          at: { type: Date, default: Date.now },
        },
        { _id: false },
      ),
      default: null,
    },
  },
  // optimisticConcurrency: two tablets editing the same order → the second save fails and is retried.
  { timestamps: true, optimisticConcurrency: true },
);
orderSchema.index({ tableLock: 1 }, { unique: true, sparse: true });
orderSchema.index({ status: 1, tableNo: 1 });
orderSchema.index({ 'payment.paidAt': 1 });
orderSchema.index({ status: 1, type: 1 });
orderSchema.index({ createdAt: -1 });
// One saved offline round can belong to one order only, even if two requests race.
orderSchema.index({ offlineRefs: 1 }, { unique: true, sparse: true });
orderSchema.index({ 'fiscal.status': 1 }, { sparse: true });
orderSchema.index({ 'lines.status': 1, createdAt: -1 });

export type Order = InferSchemaType<typeof orderSchema>;
export const OrderModel = model('Order', orderSchema);
