import type { LocalizedText } from '@pos/shared/i18n';
import type { Category, MenuItem, OptionGroup, StaffRole } from '@pos/shared/schemas';

export type { Category, MenuItem, OptionGroup, StaffRole };

/** A staff member as the manager sees them (never the PIN). */
export type AdminStaff = { id: string; name: string; role: StaffRole; avatarColor: string; isActive: boolean };

export type AdminSection = 'menu' | 'staff' | 'reports' | 'udhar';

/** A customer with an udhar (credit) account. */
export type CreditCustomer = { id: string; name: string; phone: string; address?: string; balance: number; creditLimit: number };
export type CreditEntry = {
  id: string;
  kind: 'sale' | 'payment' | 'adjust';
  /** + owes more, − paid back or reduced */
  amount: number;
  balanceAfter: number;
  orderNumber?: number;
  method?: 'cash' | 'card' | 'bank' | 'wallet';
  note?: string;
  staffName?: string;
  createdAt: string;
};

type Money = { count: number; amount: number };

/** GET /reports/summary — one business day or a span of days. */
export type Summary = {
  fromDate: string;
  toDate: string;
  orders: number;
  sales: number;
  gross: number;
  discounts: number;
  tax: number;
  average: number;
  byMethod: Record<'cash' | 'card' | 'bank' | 'wallet' | 'credit', Money>;
  /** Udhar paid back (not a sale; cash goes in the drawer). */
  creditCollected: Record<'cash' | 'card' | 'bank' | 'wallet', Money>;
  byType: Record<'dine_in' | 'takeaway' | 'delivery', Money>;
  byHour: ({ hour: number } & Money)[];
  byDay: ({ date: string } & Money)[];
  topItems: { menuItemId: string; name: LocalizedText; quantity: number; amount: number }[];
  voids: { orders: number; ordersValue: number; lines: number; linesValue: number };
  open: Money;
};

export type DayClose = {
  id: string;
  date: string;
  closedByName: string;
  closedAt: string;
  openingCash: number;
  cashSales: number;
  udharCash?: number;
  expectedCash: number;
  countedCash: number;
  difference: number;
  openOrdersLeft: number;
  note?: string;
};

export type DayCloseStatus = { date: string; summary: Summary; cashSales: number; udharCash: number; closed: DayClose | null };

/** A paid bill the tax authority has not accepted yet. */
export type UnsentInvoice = {
  orderId: string;
  number: number;
  total: number;
  paidAt: string | null;
  status: 'pending' | 'failed';
  attempts: number;
  lastError: string | null;
};
