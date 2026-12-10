import { priceItem } from '@pos/shared';
import { isFeatureEnabled, type FeatureKey } from '@pos/shared/config';
import type { CreateOrderInput, OrderType, PayOrderInput, PaymentMethod } from '@pos/shared/schemas';
import { nextSequence, OrderModel } from '../../db/models/index.ts';
import { badRequest, notFound } from '../../lib/errors.ts';
import { menuRepository } from '../menu/menu.repository.ts';

/** pos.config.ts → features: switched-off features are refused here, not just hidden in the UI. */
const ORDER_TYPE_FEATURE: Record<OrderType, FeatureKey> = { dine_in: 'dineIn', takeaway: 'takeaway', delivery: 'delivery' };
const PAYMENT_FEATURE: Record<PaymentMethod, FeatureKey> = { cash: 'cashPayment', card: 'cardPayment', wallet: 'walletPayment' };

const requireFeature = (key: FeatureKey) => {
  if (!isFeatureEnabled(key)) throw badRequest('FEATURE_DISABLED', `"${key}" is turned off for this restaurant`);
};

/**
 * Business rules live here. Prices and totals are ALWAYS computed on the server —
 * the tablet only sends item ids and quantities.
 */
export const ordersService = {
  async create(input: CreateOrderInput, staffId?: string) {
    requireFeature(ORDER_TYPE_FEATURE[input.type]);
    if (input.type === 'dine_in' && !input.tableNo) {
      throw badRequest('TABLE_REQUIRED', 'Dine-in orders need a table number');
    }
    const items = await menuRepository.findItemsByIds(input.lines.map((l) => l.menuItemId));
    const byId = new Map(items.map((i) => [i.id, i]));

    const lines = input.lines.map((l) => {
      const item = byId.get(l.menuItemId);
      if (!item) throw notFound(`Menu item ${l.menuItemId}`);
      if (!item.isAvailable) throw badRequest('ITEM_UNAVAILABLE', `${item.name.en} is not available`);
      // Same function the tablet uses to show the price, so the bill always matches the screen.
      const priced = priceItem(item, l.choiceIds);
      if (!priced.ok) throw badRequest(priced.code, `${item.name.en}: ${priced.message}`);
      const choices = priced.choices.map(({ groupId, id, name, priceDelta }) => ({ groupId, id, name, priceDelta }));
      return { menuItemId: item.id, name: item.name, unitPrice: priced.unitPrice, choices, quantity: l.quantity, note: l.note };
    });
    const total = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

    // Single document insert → atomic, no transaction needed.
    const order = await OrderModel.create({
      number: await nextSequence('order'),
      type: input.type,
      tableNo: input.tableNo,
      staffId,
      lines,
      total,
    });
    return order.toJSON();
  },

  async pay(orderId: string, input: PayOrderInput, staffId?: string) {
    requireFeature(PAYMENT_FEATURE[input.method]);
    const order = await OrderModel.findById(orderId);
    if (!order) throw notFound('Order');
    if (input.received < order.total) throw badRequest('NOT_ENOUGH', 'Received less than total');

    const change = input.received - order.total;
    // Conditional update: if two tablets press "Pay" at once, only one wins.
    const paid = await OrderModel.findOneAndUpdate(
      { _id: orderId, status: { $ne: 'paid' } },
      {
        $set: {
          status: 'paid',
          payment: { method: input.method, amount: order.total, received: input.received, change, staffId },
        },
      },
      { returnDocument: 'after' },
    );
    if (!paid) throw badRequest('ALREADY_PAID', 'Order is already paid');
    return { orderId, total: order.total, received: input.received, change };
  },
};
