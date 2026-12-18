'use client';

import { useEffect, useState } from 'react';
import { useErrorText } from '@/lib/use-error-text';
import { getActiveOrders, getTables } from '../api/tables';
import type { ActiveOrder, BoardType, DiningTable } from '../types';
import { OrderList } from './order-list';
import { TableGrid } from './table-grid';

/** How often the board refreshes, so tablets see each other's orders. */
const REFRESH_MS = 10_000;

type Board = { tables: DiningTable[]; orders: ActiveOrder[]; at: number };

async function load(type: BoardType): Promise<Board> {
  const at = Date.now();
  if (type === 'dine_in') return { tables: await getTables(), orders: [], at };
  return { tables: [], orders: await getActiveOrders(type), at };
}

/** Live tables (dine-in) or the open takeaway / delivery orders. */
export function TablesBoard({ type }: { type: BoardType }) {
  const errorText = useErrorText();
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const tick = () =>
      load(type)
        .then((b) => {
          if (!live) return;
          setBoard(b);
          setError(null);
        })
        .catch((e) => live && setError(errorText(e)));
    tick();
    const timer = setInterval(tick, REFRESH_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
    // errorText only formats text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {error && <p role="alert" className="rounded-xl border-2 border-danger bg-danger-tint p-3 text-lg font-bold text-danger">{error}</p>}
      {!board ? (
        <div className="grid flex-1 grid-cols-4 gap-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-line/50" />
          ))}
        </div>
      ) : type === 'dine_in' ? (
        <TableGrid tables={board.tables} />
      ) : (
        <OrderList type={type} orders={board.orders} now={board.at} />
      )}
    </div>
  );
}
