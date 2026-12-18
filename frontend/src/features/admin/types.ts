import type { LocalizedText } from '@pos/shared/i18n';
import type { Category, MenuItem, OptionGroup, StaffRole } from '@pos/shared/schemas';

export type { Category, MenuItem, OptionGroup, StaffRole };

/** A staff member as the manager sees them (never the PIN). */
export type AdminStaff = { id: string; name: string; role: StaffRole; avatarColor: string; isActive: boolean };

export type AdminSection = 'menu' | 'staff' | 'reports';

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
  byMethod: Record<'cash' | 'card' | 'wallet' | 'credit', Money>;
  byType: Record<'dine_in' | 'takeaway' | 'delivery', Money>;
  byHour: ({ hour: number } & Money)[];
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
  expectedCash: number;
  countedCash: number;
  difference: number;
  openOrdersLeft: number;
  note?: string;
};

export type DayCloseStatus = { date: string; summary: Summary; cashSales: number; closed: DayClose | null };
