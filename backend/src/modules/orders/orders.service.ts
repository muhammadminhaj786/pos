import { mongo, type HydratedDocument } from 'mongoose';
import { orderTotals, priceItem } from '@pos/shared';
import { isFeatureEnabled, posConfig, type FeatureKey } from '@pos/shared/config';
import type {
  DiscountRequest,
  AddLinesInput,
  OpenItemInput,
  CreateOrderInput,
  ListOrdersQuery,
  OrderType,
  PayOrderInput,
  PaymentMethod,
  RemoveLineInput,
  SetCustomerInput,
  VoidOrderInput,
} from '@pos/shared/schemas';
import { nextSequence, OrderModel, type Order } from '../../db/models/index.ts';
import { AppError, badRequest, conflict, notFound } from '../../lib/errors.ts';
import type { SessionStaff } from '../../lib/session.ts';
import { creditService } from '../credit/credit.service.ts';
import { customersService } from '../customers/customers.service.ts';
import { fiscalService } from '../fiscal/fiscal.service.ts';
import { menuRepository } from '../menu/menu.repository.ts';
import { stockService } from '../menu/stock.service.ts';
import { staffService } from '../staff/staff.service.ts';

/** pos.config.ts → features: switched-off features are refused here, not just hidden in the UI. */
const ORDER_TYPE_FEATURE: Record<OrderType, FeatureKey> = { dine_in: 'dineIn', takeaway: 'takeaway', delivery: 'delivery' };
const PAYMENT_FEATURE: Record<PaymentMethod, FeatureKey> = {
  cash: 'cashPayment',
  card: 'cardPayment',
  bank: 'bankPayment',
  wallet: 'walletPayment',
  credit: 'creditUdhar',
};

export const requireFeature = (key: FeatureKey) => {
  if (!isFeatureEnabled(key)) throw badRequest('FEATURE_DISABLED', `"${key}" is turned off for this restaurant`);
};

type OrderDoc = HydratedDocument<Order>;
const ACTIVE = ['open', 'sent'] as const;

/** API shape: the Mongo-only table lock stays inside the server. */
export function toApiOrder(doc: OrderDoc) {
  const json = doc.toJSON() as Record<string, unknown>;
  delete json.tableLock;
  return json;
}

/** Turns the tablet's lines (ids + options) into priced lines. Prices ALWAYS come from the server. */
async function priceLines(input: CreateOrderInput['lines'], staffId: string, send: boolean) {
  const items = await menuRepository.findItemsByIds(input.map((l) => l.menuItemId));
  const byId = new Map(items.map((i) => [i.id, i]));
  const now = new Date();

  return input.map((l) => {
    const item = byId.get(l.menuItemId);
    if (!item) throw notFound(`Menu item ${l.menuItemId}`);
    if (!item.isAvailable) throw badRequest('ITEM_UNAVAILABLE', `${item.name.en} is not available`);
    if (item.dealItems.length) requireFeature('deals');
    // Same function the tablet uses to show the price, so the bill always matches the screen.
    const priced = priceItem(item, l.choiceIds);
    if (!priced.ok) throw badRequest(priced.code, `${item.name.en}: ${priced.message}`);
    const choices = priced.choices.map(({ groupId, id, name, priceDelta }) => ({ groupId, id, name, priceDelta }));
    return {
      menuItemId: item.id,
      name: item.name,
      unitPrice: priced.unitPrice,
      choices,
      dealItems: item.dealItems,
      quantity: l.quantity,
      note: l.note,
      addedBy: staffId,
      status: send ? ('sent' as const) : ('new' as const),
      sentAt: send ? now : undefined,
    };
  });
}

/**
 * Totals and open/sent status always follow the lines. A paid or cancelled order keeps the
 * totals it had (the kitchen can still mark its dishes ready).
 */
function refresh(order: OrderDoc) {
  if (order.status !== 'open' && order.status !== 'sent') return;
  const totals = orderTotals(order.lines, order.discount, posConfig.tax.percent);
  order.subtotal = totals.subtotal;
  order.tax = totals.tax;
  order.total = totals.total;
  if (order.discount) order.discount.amount = totals.discount;
  order.status = order.lines.some((l) => l.status === 'new') ? 'open' : 'sent';
}

async function load(orderId: string): Promise<OrderDoc> {
  const order = await OrderModel.findById(orderId);
  if (!order) throw notFound('Order');
  return order;
}

function requireActive(order: OrderDoc) {
  if (order.status === 'paid') throw badRequest('ALREADY_PAID', 'Order is already paid');
  if (order.status === 'void') throw badRequest('ORDER_VOID', 'Order was cancelled');
}

/**
 * Load → change → save. If another tablet saved the same order in between, Mongoose refuses
 * the save (optimisticConcurrency) and we start again from the fresh copy.
 */
async function mutate(orderId: string, change: (order: OrderDoc) => void | Promise<void>) {
  for (let attempt = 0; ; attempt++) {
    const order = await load(orderId);
    await change(order);
    refresh(order);
    try {
      await order.save();
      return toApiOrder(order);
    } catch (e) {
      if (e instanceof Error && e.name === 'VersionError' && attempt < 3) continue;
      throw e;
    }
  }
}

/**
 * Offline mode: an order taken without internet keeps the time it was really taken, so reports and
 * the kitchen see it in the right place. A time in the future or more than 3 days old is ignored.
 */
function takenAtOrNull(iso: string): { createdAt: Date; takenOfflineAt: Date } | null {
  const at = new Date(iso);
  const now = Date.now();
  if (Number.isNaN(at.getTime()) || at.getTime() > now + 5 * 60_000 || at.getTime() < now - 3 * 24 * 3600_000) return null;
  return { createdAt: at, takenOfflineAt: at };
}

const isDuplicateKey = (e: unknown) => e instanceof mongo.MongoServerError && e.code === 11000;

/**
 * Business rules live here. Prices and totals are ALWAYS computed on the server —
 * the tablet only sends item ids and quantities.
 */
export const ordersService = {
  async list(q: ListOrdersQuery) {
    const filter: Record<string, unknown> = {};
    if (q.active === 'true') filter.status = { $in: ACTIVE };
    if (q.active === 'false') filter.status = { $nin: ACTIVE };
    if (q.type) filter.type = q.type;
    if (q.tableNo) filter.tableNo = q.tableNo;
    if (q.from || q.to) filter.createdAt = { ...(q.from && { $gte: new Date(q.from) }), ...(q.to && { $lt: new Date(q.to) }) };
    const docs = await OrderModel.find(filter).sort({ createdAt: -1 }).limit(q.limit);
    return docs.map(toApiOrder);
  },

  get: async (orderId: string) => toApiOrder(await load(orderId)),

  async create(input: CreateOrderInput, staff: SessionStaff) {
    requireFeature(ORDER_TYPE_FEATURE[input.type]);
    // Offline mode: this saved order already reached the server (the answer was lost) → same order back.
    if (input.offlineRef) {
      const seen = await OrderModel.findOne({ offlineRefs: input.offlineRef });
      if (seen) return toApiOrder(seen);
    }
    const isTable = input.type === 'dine_in';
    if (isTable && !input.tableNo) throw badRequest('TABLE_REQUIRED', 'Dine-in orders need a table number');
    if (input.type === 'delivery' && !input.customer?.address) {
      throw badRequest('CUSTOMER_REQUIRED', 'Delivery orders need the customer name, phone and address');
    }

    const lines = await priceLines(input.lines, staff.id, input.send === true);
    await stockService.take(lines);
    const customer = input.customer ? await customersService.upsert(input.customer, true).catch(async (e) => {
      await stockService.giveBack(lines);
      throw e;
    }) : null;
    const order = new OrderModel({
      number: await nextSequence('order'),
      type: input.type,
      tableNo: isTable ? input.tableNo : undefined,
      tableLock: isTable ? input.tableNo : undefined,
      staffId: staff.id,
      ...(customer && input.customer && {
        customerId: customer._id,
        customer: { name: input.customer.name, phone: input.customer.phone, address: input.customer.address },
      }),
      lines,
      ...(input.offlineRef ? { offlineRefs: [input.offlineRef], ...(input.takenAt ? takenAtOrNull(input.takenAt) : null) } : null),
    });
    refresh(order);
    try {
      await order.save();
    } catch (e) {
      await stockService.giveBack(lines);
      // The same offline order arrived twice at the same moment: the first one won, return it.
      if (input.offlineRef && isDuplicateKey(e) && (e as { keyPattern?: Record<string, unknown> }).keyPattern?.offlineRefs) {
        const first = await OrderModel.findOne({ offlineRefs: input.offlineRef });
        if (first) return toApiOrder(first);
      }
      if (isDuplicateKey(e)) {
        throw new AppError(409, 'TABLE_HAS_ORDER', `Table ${input.tableNo} already has an open order`);
      }
      throw e;
    }
    return toApiOrder(order);
  },

  /** A second round for the same table, or more food before the first was sent. */
  async addLines(orderId: string, input: AddLinesInput, staff: SessionStaff) {
    const ref = input.offlineRef;
    // Offline mode: this round was already added (the answer was lost on the way back).
    if (ref) {
      const order = await load(orderId);
      if (order.offlineRefs?.includes(ref)) return toApiOrder(order);
    }
    const lines = await priceLines(input.lines, staff.id, input.send === true);
    await stockService.take(lines);
    let duplicate = false;
    try {
      const saved = await mutate(orderId, (order) => {
        duplicate = Boolean(ref && order.offlineRefs?.includes(ref));
        if (duplicate) return; // added by a request that raced this one
        requireActive(order);
        order.lines.push(...lines);
        if (ref) order.set('offlineRefs', [...(order.offlineRefs ?? []), ref]);
      });
      if (duplicate) await stockService.giveBack(lines);
      return saved;
    } catch (e) {
      await stockService.giveBack(lines);
      throw e;
    }
  },

  /** A dish or charge that is not on the menu, with a typed name and price. Needs a manager. */
  async addOpenItem(orderId: string, input: OpenItemInput, staff: SessionStaff) {
    requireFeature('openItem');
    const approver = await staffService.approveAsManager(staff, input);
    const send = input.send === true;
    return mutate(orderId, (order) => {
      requireActive(order);
      order.lines.push({
        name: { en: input.name },
        unitPrice: input.price,
        choices: [],
        dealItems: [],
        quantity: input.quantity,
        note: input.note,
        addedBy: staff.id,
        openItemBy: approver.id,
        status: send ? 'sent' : 'new',
        sentAt: send ? new Date() : undefined,
      });
    });
  },

  /** Add or correct the customer on an open order (e.g. the rider needs a fuller address). */
  async setCustomer(orderId: string, input: SetCustomerInput) {
    const customer = await customersService.upsert(input.customer, true);
    return mutate(orderId, (order) => {
      requireActive(order);
      order.set({
        customerId: customer._id,
        customer: { name: input.customer.name, phone: input.customer.phone, address: input.customer.address },
      });
    });
  },

  /** Sends every line that is still `new` to the kitchen. */
  async send(orderId: string) {
    return mutate(orderId, (order) => {
      requireActive(order);
      const now = new Date();
      let count = 0;
      for (const line of order.lines) {
        if (line.status === 'new') {
          line.status = 'sent';
          line.sentAt = now;
          count++;
        }
      }
      if (count === 0) throw badRequest('NOTHING_TO_SEND', 'All food is already with the kitchen');
    });
  },

  /**
   * Remove one line.
   *  - Not sent yet → it simply disappears from the bill.
   *  - Already with the kitchen → it stays on record as `void`, and (managerPinForVoid) needs a manager.
   */
  async removeLine(orderId: string, lineId: string, input: RemoveLineInput, staff: SessionStaff) {
    let removed: { menuItemId: string; quantity: number; dealItems: { menuItemId: unknown; quantity: number }[] } | null = null;
    const result = await mutate(orderId, async (order) => {
      requireActive(order);
      const line = order.lines.id(lineId);
      if (!line || line.status === 'void') throw notFound('Order line');
      removed = { menuItemId: String(line.menuItemId), quantity: line.quantity, dealItems: line.dealItems };
      if (line.status === 'new') {
        line.deleteOne();
        return;
      }
      const approver = isFeatureEnabled('managerPinForVoid') ? await staffService.approveAsManager(staff, input) : staff;
      line.status = 'void';
      line.set({ voidedBy: approver.id, voidedAt: new Date(), voidReason: input.reason });
    });
    // Saved: the dish goes back on the shelf. (A cooked dish that was thrown away is corrected by the manager.)
    if (removed) await stockService.giveBack([removed]);
    return result;
  },

  /** Cancel the whole order before payment. Food already sent needs a manager (managerPinForVoid). */
  async voidOrder(orderId: string, input: VoidOrderInput, staff: SessionStaff) {
    let back: { menuItemId: string; quantity: number; dealItems: { menuItemId: unknown; quantity: number }[] }[] = [];
    const result = await mutate(orderId, async (order) => {
      requireActive(order);
      back = order.lines
        .filter((l) => l.status !== 'void')
        .map((l) => ({ menuItemId: String(l.menuItemId), quantity: l.quantity, dealItems: l.dealItems }));
      const kitchenHasFood = order.lines.some((l) => l.status === 'sent' || l.status === 'ready');
      const approver =
        kitchenHasFood && isFeatureEnabled('managerPinForVoid') ? await staffService.approveAsManager(staff, input) : staff;
      order.status = 'void';
      order.set({ voidedBy: approver.id, voidedAt: new Date(), voidReason: input.reason, tableLock: undefined });
    });
    await stockService.giveBack(back);
    return result;
  },

  /**
   * Kitchen: one dish is ready (or not after all). Works on paid orders too: takeaway is often
   * paid before it is cooked.
   */
  async setLineReady(orderId: string, lineId: string, ready: boolean) {
    requireFeature('kitchenDisplay');
    return mutate(orderId, (order) => {
      if (order.status === 'void') throw badRequest('ORDER_VOID', 'Order was cancelled');
      const line = order.lines.id(lineId);
      if (!line || line.status === 'void' || line.status === 'new') throw notFound('Kitchen line');
      line.status = ready ? 'ready' : 'sent';
      line.set({ readyAt: ready ? new Date() : undefined, servedAt: undefined });
    });
  },

  /** Kitchen: the whole ticket is ready. */
  async setOrderReady(orderId: string) {
    requireFeature('kitchenDisplay');
    return mutate(orderId, (order) => {
      if (order.status === 'void') throw badRequest('ORDER_VOID', 'Order was cancelled');
      const now = new Date();
      let count = 0;
      for (const line of order.lines) {
        if (line.status === 'sent') {
          line.status = 'ready';
          line.readyAt = now;
          count++;
        }
      }
      if (count === 0) throw badRequest('NOTHING_TO_COOK', 'Nothing is waiting in the kitchen for this order');
    });
  },

  /** Waiter took the ready dishes to the table: the "food ready" badge goes away. */
  async pickedUp(orderId: string) {
    return mutate(orderId, (order) => {
      if (order.status === 'void') throw badRequest('ORDER_VOID', 'Order was cancelled');
      const now = new Date();
      for (const line of order.lines) if (line.status === 'ready' && !line.servedAt) line.servedAt = now;
    });
  },

  /** Money off the bill. Always needs a manager: their own login, or their PIN on this tablet. */
  async setDiscount(orderId: string, input: DiscountRequest, staff: SessionStaff) {
    requireFeature('discounts');
    const approver = await staffService.approveAsManager(staff, input);
    return mutate(orderId, (order) => {
      requireActive(order);
      order.set('discount', {
        kind: input.kind,
        value: input.value,
        amount: 0,
        reason: input.reason,
        approvedBy: approver.id,
        approvedByName: approver.name,
        at: new Date(),
      });
    });
  },

  /** Take the discount off again (no manager needed: the bill only goes up). */
  async removeDiscount(orderId: string) {
    return mutate(orderId, (order) => {
      requireActive(order);
      order.set('discount', null);
    });
  },

  /** The table asked for the bill. Shown in blue on the tables screen. */
  async requestBill(orderId: string) {
    return mutate(orderId, (order) => {
      requireActive(order);
      order.billRequestedAt = new Date();
    });
  },

  async pay(orderId: string, input: PayOrderInput, staffId?: string) {
    requireFeature(PAYMENT_FEATURE[input.method]);
    const order = await load(orderId);
    if (order.status === 'paid') throw badRequest('ALREADY_PAID', 'Order is already paid');
    if (order.status === 'void') throw badRequest('ORDER_VOID', 'Order was cancelled');
    if (order.lines.every((l) => l.status === 'void')) throw badRequest('EMPTY_ORDER', 'Order has no food on it');
    const onCredit = input.method === 'credit';
    if (onCredit && !order.customerId) throw badRequest('CUSTOMER_REQUIRED', 'Add the customer before putting the bill on udhar');
    if (!onCredit && input.received < order.total) throw badRequest('NOT_ENOUGH', 'Received less than total');

    // Udhar: nothing is handed over; the whole bill goes on the customer's account first.
    const received = onCredit ? 0 : input.received;
    const change = onCredit ? 0 : input.received - order.total;
    const credit = onCredit ? await creditService.charge(order.customerId!, order.total, { id: order._id, number: order.number }, staffId) : null;
    // Conditional update: if two tablets press "Pay" at once, only one wins.
    // The total is part of the filter too: if food was added after the cashier saw the bill, pay fails.
    const paid = await OrderModel.findOneAndUpdate(
      { _id: orderId, status: { $in: ACTIVE }, total: order.total },
      {
        $set: {
          status: 'paid',
          payment: { method: input.method, amount: order.total, received, change, staffId },
        },
        $unset: { tableLock: 1 },
        // Bump the version so an edit that loaded the order before this payment cannot save over it.
        $inc: { __v: 1 },
      },
      { returnDocument: 'after' },
    );
    if (!paid) {
      await credit?.undo();
      const now = await load(orderId);
      if (now.status === 'paid') throw badRequest('ALREADY_PAID', 'Order is already paid');
      throw conflict('ORDER_CHANGED', 'The bill changed. Check the new total and try again');
    }
    await credit?.commit();
    // Tax invoice: tried once now; if the authority is down the bill stays paid and is retried later.
    const fiscal = fiscalService.enabled() ? await fiscalService.send(orderId) : null;
    return { orderId, total: order.total, received, change, fiscal };
  },
};
