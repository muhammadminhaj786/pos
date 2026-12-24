import { z } from 'zod';
import { idSchema, rupeesSchema } from './common.ts';
import { customerInputSchema } from './customer.ts';
import { pinSchema } from './staff.ts';

export const orderTypeSchema = z.enum(['dine_in', 'takeaway', 'delivery']);
/** open = has food not yet sent to the kitchen · sent = all food sent · paid · void = cancelled. */
export const orderStatusSchema = z.enum(['open', 'sent', 'paid', 'void']);
/** new = on the bill, not sent yet · sent = kitchen has it · ready = kitchen finished it · void = removed. */
export const lineStatusSchema = z.enum(['new', 'sent', 'ready', 'void']);
/**
 * bank = bank transfer (IBFT / Raast) to the restaurant's account · wallet = Easypaisa / JazzCash.
 * credit = udhar: the bill goes on the customer's account (features.creditUdhar).
 */
export const paymentMethodSchema = z.enum(['cash', 'card', 'bank', 'wallet', 'credit']);

export const orderLineInputSchema = z.object({
  menuItemId: idSchema,
  quantity: z.number().int().min(1).max(99),
  /** Chosen option ids, e.g. ["half", "raita"]. Missing "pick one" groups use their first choice. */
  choiceIds: z.array(z.string().max(40)).max(20).optional(),
  note: z.string().max(120).optional(),
});

/**
 * Offline mode: a random id the tablet made when it saved the order without internet.
 * The server keeps it on the order, so sending the same saved order twice never makes two orders.
 */
export const offlineRefSchema = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);

export const createOrderSchema = z.object({
  type: orderTypeSchema,
  tableNo: z.number().int().positive().optional(),
  lines: z.array(orderLineInputSchema).min(1),
  /** true = send the food to the kitchen straight away. */
  send: z.boolean().optional(),
  /** Delivery: required (name, phone, address). Takeaway: optional, e.g. to call when ready. */
  customer: customerInputSchema.optional(),
  /** Offline mode: the id the tablet gave this order while it had no internet. */
  offlineRef: offlineRefSchema.optional(),
  /** Offline mode: when the order was really taken (the order is saved with this time). */
  takenAt: z.iso.datetime({ offset: true }).optional(),
});

export const setCustomerSchema = z.object({ customer: customerInputSchema });

/** Add more food to an order that is already open (a table orders a second round). */
export const addLinesSchema = z.object({
  lines: z.array(orderLineInputSchema).min(1),
  send: z.boolean().optional(),
  /** Offline mode: the id of the round saved on the tablet without internet (added only once). */
  offlineRef: offlineRefSchema.optional(),
});

const managerFields = {
  /** Needed when a waiter or cashier removes food the kitchen already has (managerPinForVoid). */
  managerId: idSchema.optional(),
  managerPin: z.string().regex(/^\d{4}$/).optional(),
};

export const removeLineSchema = z.object({
  ...managerFields,
  reason: z.string().trim().max(120).optional(),
});

export const voidOrderSchema = z.object({
  ...managerFields,
  reason: z.string().trim().min(1).max(120),
});

export const listOrdersQuerySchema = z.object({
  /** true = only orders not yet paid or cancelled. */
  active: z.enum(['true', 'false']).optional(),
  type: orderTypeSchema.optional(),
  tableNo: z.coerce.number().int().positive().optional(),
  /** ISO date-time range on when the order was made. */
  from: z.iso.datetime({ offset: true }).optional(),
  to: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export const payOrderSchema = z.object({
  method: paymentMethodSchema,
  received: rupeesSchema,
});

export type OrderType = z.infer<typeof orderTypeSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
/** Money off the whole bill. Always approved by a manager (their own login, or their PIN on this tablet). */
export const discountSchema = z
  .object({
    kind: z.enum(['percent', 'amount']),
    value: z.number().int().positive(),
    reason: z.string().trim().min(1).max(120),
    managerId: idSchema.optional(),
    managerPin: pinSchema.optional(),
  })
  .refine((d) => d.kind !== 'percent' || d.value <= 100, { message: 'A percent discount is 1 to 100', path: ['value'] });

export type DiscountRequest = z.infer<typeof discountSchema>;

/** Kitchen: a dish is ready (or, by mistake, not ready after all). */
export const lineReadySchema = z.object({ ready: z.boolean().default(true) });

/**
 * Open item (features.openItem): a dish or charge that is not on the menu, with a typed name
 * and price, e.g. "Extra gravy" Rs 150. A manager approves it (their login or their PIN).
 */
export const openItemSchema = z.object({
  name: z.string().trim().min(2).max(60),
  price: z.number().int().min(1).max(1_000_000),
  quantity: z.number().int().min(1).max(99).default(1),
  note: z.string().trim().max(120).optional(),
  send: z.boolean().optional(),
  ...managerFields,
});
export type OpenItemInput = z.infer<typeof openItemSchema>;

export type LineStatus = z.infer<typeof lineStatusSchema>;
export type SetCustomerInput = z.infer<typeof setCustomerSchema>;
export type AddLinesInput = z.infer<typeof addLinesSchema>;
export type RemoveLineInput = z.infer<typeof removeLineSchema>;
export type VoidOrderInput = z.infer<typeof voidOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type PayOrderInput = z.infer<typeof payOrderSchema>;
