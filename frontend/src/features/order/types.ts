import type { PricedChoice } from '@pos/shared';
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

export type CreatedOrder = { id: string; number: number; total: number };
