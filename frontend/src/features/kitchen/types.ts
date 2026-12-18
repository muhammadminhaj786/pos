import type { LocalizedText } from '@pos/shared/i18n';

export type KitchenLine = {
  id: string;
  name: LocalizedText;
  choices: LocalizedText[];
  /** Dishes inside a deal, already multiplied by the number of deals. */
  dealItems: { name: LocalizedText; quantity: number }[];
  quantity: number;
  note: string | null;
  status: 'sent' | 'ready';
  sentAt: string | null;
};

export type KitchenTicket = {
  orderId: string;
  number: number;
  type: 'dine_in' | 'takeaway' | 'delivery';
  tableNo: number | null;
  customerName: string | null;
  paid: boolean;
  waitingSince: string | null;
  readyAt: string | null;
  lines: KitchenLine[];
};

export type KitchenBoard = { cooking: KitchenTicket[]; ready: KitchenTicket[] };
