export type TableStatus = 'free' | 'eating' | 'wantsBill';
export type DiningTable = { no: number; status: TableStatus; total?: number; minutes?: number };
