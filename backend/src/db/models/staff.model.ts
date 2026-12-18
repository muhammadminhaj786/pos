import { Schema, model, type InferSchemaType } from 'mongoose';

const staffSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['waiter', 'cashier', 'manager', 'kitchen'], default: 'waiter', required: true },
    /** scrypt hash "salt:hash" of the 4-digit PIN — never the PIN itself. Hidden from queries by default. */
    pinHash: { type: String, required: true, select: false },
    avatarColor: { type: String, default: '#0F766E' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export type Staff = InferSchemaType<typeof staffSchema>;
export const StaffModel = model('Staff', staffSchema);
