import { escPos, kitchenTicketText, receiptText, type Receipt } from '@pos/shared';
import { posConfig } from '@pos/shared/config';
import { OrderModel } from '../../db/models/index.ts';
import { notFound } from '../../lib/errors.ts';
import { requireFeature } from '../orders/orders.service.ts';

const METHOD_NAMES: Record<string, string> = { cash: 'Cash', card: 'Card', bank: 'Bank transfer', wallet: 'Easypaisa/JazzCash', credit: 'Udhar' };

const when = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: posConfig.business.timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);

type Format = 'json' | 'text' | 'escpos';

async function load(orderId: string) {
  requireFeature('receiptPrinting');
  const order = await OrderModel.findById(orderId).lean();
  if (!order) throw notFound('Order');
  return order;
}

const whereOf = (o: { type: string; tableNo?: number | null }) =>
  o.type === 'dine_in' ? `Table ${o.tableNo}` : o.type === 'takeaway' ? 'Takeaway' : 'Delivery';

/** JSON for the print page, text for a plain printer, ESC/POS bytes for a thermal printer. */
function render(text: string, json: unknown, format: Format) {
  if (format === 'text') return { type: 'text/plain; charset=utf-8', body: text };
  if (format === 'escpos') return { type: 'application/octet-stream', body: Buffer.from(escPos(text)) };
  return { type: 'application/json; charset=utf-8', body: json };
}

export const receiptsService = {
  async receipt(orderId: string, format: Format = 'json') {
    const o = await load(orderId);
    const r = posConfig.receipt;
    const fiscal = o.fiscal?.status === 'sent' ? o.fiscal : null;
    const tax = o.tax ?? 0;
    const receipt: Receipt = {
      restaurant: posConfig.restaurant.name.en,
      address: r.address,
      phone: r.phone,
      taxNumber: r.taxNumber,
      footer: r.footer,
      number: o.number,
      where: whereOf(o),
      customer: o.customer ? { name: o.customer.name, phone: o.customer.phone, address: o.customer.address ?? undefined } : null,
      at: when(o.payment?.paidAt ?? new Date()),
      lines: o.lines
        .filter((l) => l.status !== 'void')
        .map((l) => ({ name: l.name, choices: l.choices.map((c) => c.name),
      dealItems: l.dealItems.map((d) => ({ name: d.name, quantity: d.quantity })), quantity: l.quantity, unitPrice: l.unitPrice })),
      subtotal: o.subtotal,
      discount: o.discount?.amount ?? 0,
      discountLabel: o.discount ? (o.discount.kind === 'percent' ? `Discount ${o.discount.value}%` : 'Discount') : undefined,
      tax,
      taxLabel: posConfig.tax.label,
      total: o.total,
      payment: o.payment ? { method: METHOD_NAMES[o.payment.method] ?? o.payment.method, received: o.payment.received, change: o.payment.change } : null,
      fiscalNumber: fiscal?.invoiceNumber ?? null,
      fiscalLabel: fiscal ? `${fiscal.authority.toUpperCase()} invoice` : undefined,
      currency: posConfig.currency.symbol,
    };
    return render(receiptText(receipt, r.width), receipt, format);
  },

  /** Kitchen ticket for printers in kitchens without a screen. `all` = every dish, else the last round sent. */
  async kitchenTicket(orderId: string, all: boolean, format: Exclude<Format, 'json'> = 'text') {
    const o = await load(orderId);
    const sent = o.lines.filter((l) => l.status === 'sent' || l.status === 'ready');
    const last = Math.max(0, ...sent.map((l) => (l.sentAt ? new Date(l.sentAt).getTime() : 0)));
    const lines = (all ? sent : sent.filter((l) => l.sentAt && new Date(l.sentAt).getTime() === last)).map((l) => ({
      name: l.name,
      choices: l.choices.map((c) => c.name),
      dealItems: l.dealItems.map((d) => ({ name: d.name, quantity: d.quantity })),
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      note: l.note,
    }));
    const text = kitchenTicketText({ number: o.number, where: whereOf(o), at: when(last ? new Date(last) : new Date()), lines }, posConfig.receipt.width);
    return render(text, null, format);
  },
};
