'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { isFeatureEnabled } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { useErrorText } from '@/lib/use-error-text';
import { getActiveOrders, getTables } from '../api/tables';
import type { ActiveOrder, BoardType, DiningTable } from '../types';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { OrderList } from './order-list';
import { TableGrid, TableLegend } from './table-grid';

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
  const t = useTranslations('offline');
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
    <div className="-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1 pb-4">
      {error && (
        <Notice>
          {error}
          {/* Offline mode: the restaurant keeps taking orders while the server can't be reached. */}
          {isFeatureEnabled('offlineMode') && (
            <Button size="sm" asChild className="mt-2 flex w-fit">
              <Link href="/offline">
                <Icon name="wifiOff" /> {t('takeOffline')}
              </Link>
            </Button>
          )}
        </Notice>
      )}
      {!board ? (
        <div className="grid content-start gap-3 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))] sm:gap-4 sm:[grid-template-columns:repeat(auto-fill,minmax(180px,1fr))]" aria-busy>
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="min-h-36 rounded-2xl bg-line/70 sm:min-h-40" />
          ))}
        </div>
      ) : type === 'dine_in' ? (
        <>
          <TableLegend tables={board.tables} />
          <TableGrid tables={board.tables} />
        </>
      ) : (
        <OrderList type={type} orders={board.orders} now={board.at} />
      )}
    </div>
  );
}
