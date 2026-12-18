import { model, Schema, type InferSchemaType } from 'mongoose';

/**
 * One row per `Idempotency-Key` a tablet sent. A tablet that lost its connection resends the
 * same request with the same key; the saved answer is returned instead of doing it twice
 * (no double orders, no double payments). Rows delete themselves after 24 hours.
 */
const idempotencyKeySchema = new Schema({
  staffId: { type: String, required: true },
  key: { type: String, required: true },
  method: { type: String, required: true },
  url: { type: String, required: true },
  state: { type: String, enum: ['running', 'done'], required: true },
  statusCode: Number,
  body: String,
  createdAt: { type: Date, default: Date.now, expires: 24 * 3600 },
});
idempotencyKeySchema.index({ staffId: 1, key: 1 }, { unique: true });

export type IdempotencyKey = InferSchemaType<typeof idempotencyKeySchema>;
export const IdempotencyKeyModel = model('IdempotencyKey', idempotencyKeySchema);
