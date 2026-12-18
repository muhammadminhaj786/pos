import type { PricedChoice } from '@pos/shared';
import type { LocalizedText } from '@pos/shared/i18n';
import type { Category, MenuItem } from '@pos/shared/schemas';

export type Menu = { categories: Category[]; items: MenuItem[] };

/** Who the order is for. Comes from the URL: /order/5, /order/takeaway, /order/delivery */
export type OrderTarget = { type: 'dine_in'; tableNo: number } | { type: 'takeaway' | 'delivery' };

/** One row in the order panel. Same item with different options = different rows. */
export type CartLine = {
  key: string;
  item: MenuItem;
  choices: PricedChoice[];
  /** Price of one, with options. Shown only: the server recomputes it with the same priceItem(). */
  unitPrice: number;
  quantity: number;
};

/** A line as the server keeps it (prices already decided). */
export type ServerLine = {
  id: string;
  /** Missing on an open item (typed name and price). */
  menuItemId?: string;
  name: LocalizedText;
  choices: { groupId: string; id: string; name: LocalizedText; priceDelta: number }[];
  /** Dishes inside a deal, per one deal. */
  dealItems?: { menuItemId: string; name: LocalizedText; quantity: number }[];
  unitPrice: number;
  quantity: number;
  note?: string;
  status: 'new' | 'sent' | 'ready' | 'void';
  /** The waiter took the ready dish to the table. */
  servedAt?: string;
};

/** Name, phone and address typed on the delivery form. */
export type CustomerDraft = { name: string; phone: string; address?: string };
export type Customer = CustomerDraft & { id: string; balance?: number };

export type ServerOrder = {
  id: string;
  number: number;
  type: 'dine_in' | 'takeaway' | 'delivery';
  tableNo?: number;
  status: 'open' | 'sent' | 'paid' | 'void';
  lines: ServerLine[];
  subtotal: number;
  /** Sales tax in rupees (0 when pos.config.ts → tax.percent is 0). */
  tax?: number;
  total: number;
  discount: { kind: 'percent' | 'amount'; value: number; amount: number; reason: string; approvedByName?: string } | null;
  billRequestedAt: string | null;
  createdAt: string;
  customer: CustomerDraft | null;
};
