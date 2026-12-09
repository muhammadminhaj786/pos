import { z } from 'zod';
import { idSchema, rupeesSchema } from './common.ts';

export const orderTypeSchema = z.enum(['dine_in', 'takeaway', 'delivery']);
export const orderStatusSchema = z.enum(['open', 'sent', 'paid', 'void']);
export const paymentMethodSchema = z.enum(['cash', 'card', 'wallet']);

export const orderLineInputSchema = z.object({
  menuItemId: idSchema,
  quantity: z.number().int().min(1).max(99),
  note: z.string().max(120).optional(),
});

export const createOrderSchema = z.object({
  type: orderTypeSchema,
  tableNo: z.number().int().positive().optional(),
  lines: z.array(orderLineInputSchema).min(1),
});

export const payOrderSchema = z.object({
  method: paymentMethodSchema,
  received: rupeesSchema,
});

export type OrderType = z.infer<typeof orderTypeSchema>;
export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type PayOrderInput = z.infer<typeof payOrderSchema>;
