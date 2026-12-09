import { posConfig } from '@pos/shared/config';
import type { DiningTable } from '../types';

// TODO(api): replace with GET /api/v1/tables once the tables module exists.
const demoBusy: Record<number, Omit<DiningTable, 'no'>> = {
  2: { status: 'eating', total: 1250, minutes: 32 },
  4: { status: 'wantsBill', total: 3480, minutes: 58 },
  5: { status: 'eating', total: 2450, minutes: 18 },
  8: { status: 'eating', total: 890, minutes: 6 },
  10: { status: 'wantsBill', total: 1760, minutes: 47 },
  11: { status: 'eating', total: 4100, minutes: 25 },
};

/** Table count from pos.config.ts → restaurant.tableCount. */
export const mockTables: DiningTable[] = Array.from({ length: posConfig.restaurant.tableCount }, (_, i) => ({
  no: i + 1,
  ...(demoBusy[i + 1] ?? { status: 'free' as const }),
}));
