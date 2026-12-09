import type { DiningTable } from '../types';

// TODO(api): replace with GET /api/v1/tables once the tables module exists.
export const mockTables: DiningTable[] = [
  { no: 1, status: 'free' }, { no: 2, status: 'eating', total: 1250, minutes: 32 },
  { no: 3, status: 'free' }, { no: 4, status: 'wantsBill', total: 3480, minutes: 58 },
  { no: 5, status: 'eating', total: 2450, minutes: 18 }, { no: 6, status: 'free' },
  { no: 7, status: 'free' }, { no: 8, status: 'eating', total: 890, minutes: 6 },
  { no: 9, status: 'free' }, { no: 10, status: 'wantsBill', total: 1760, minutes: 47 },
  { no: 11, status: 'eating', total: 4100, minutes: 25 }, { no: 12, status: 'free' },
];
