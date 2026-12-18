import { Schema, model, type InferSchemaType } from 'mongoose';

/**
 * Closing a business day: cash expected in the drawer vs cash counted.
 * One per business date. `summary` keeps the day's report as it was at closing time.
 */
const dayCloseSchema = new Schema(
  {
    /** Business date, YYYY-MM-DD (see businessDate in @pos/shared). */
    date: { type: String, required: true, unique: true },
    closedBy: { type: Schema.Types.ObjectId, ref: 'Staff', required: true },
    closedByName: { type: String, required: true },
    closedAt: { type: Date, default: Date.now },
    openingCash: { type: Number, required: true },
    cashSales: { type: Number, required: true },
    /** Udhar paid back in cash that day: it is in the drawer too. */
    udharCash: { type: Number, default: 0 },
    /** Cash that came in for udhar (credit) repayments. */
    cashRepayments: { type: Number, default: 0 },
    expectedCash: { type: Number, required: true },
    countedCash: { type: Number, required: true },
    /** counted − expected. Below 0 = short, above 0 = over. */
    difference: { type: Number, required: true },
    openOrdersLeft: { type: Number, default: 0 },
    note: String,
    summary: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export type DayClose = InferSchemaType<typeof dayCloseSchema>;
export const DayCloseModel = model('DayClose', dayCloseSchema);
