export type TableStatus = 'free' | 'eating' | 'wantsBill';
export type DiningTable = {
  no: number;
  status: TableStatus;
  orderId?: string;
  total?: number;
  minutes?: number;
  /** Dishes the kitchen marked ready. */
  readyCount?: number;
};

export type BoardType = 'dine_in' | 'takeaway' | 'delivery';

/** An open takeaway or delivery order in the list. */
export type ActiveOrder = {
  id: string;
  number: number;
  type: BoardType;
  status: 'open' | 'sent';
  total: number;
  createdAt: string;
  lines: { status: string; quantity: number }[];
  customer?: { name?: string; phone?: string; address?: string } | null;
};
