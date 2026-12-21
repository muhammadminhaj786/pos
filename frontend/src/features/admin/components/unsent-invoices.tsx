'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import type { UnsentInvoice } from '../types';

/** Manager: paid bills the tax authority has not accepted yet, with a Retry button each. */
export function UnsentInvoices() {
  const t = useTranslations('fiscal');
  const errorText = useErrorText();
  const [rows, setRows] = useState<UnsentInvoice[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    adminApi
      .listUnsentInvoices()
      .then((r) => live && setRows(r))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [version]);

  const retry = async (orderId: string) => {
    setBusy(orderId);
    setError(null);
    try {
      await adminApi.retryInvoice(orderId);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
      setVersion((v) => v + 1);
    }
  };

  if (!rows && !error) return null;
  return (
    <section className="grid gap-2 rounded-2xl border border-line bg-card p-4">
      <h2 className="text-2xl font-extrabold">{rows?.length ? t('title', { count: rows.length }) : t('allSent')}</h2>
      {error != null && (
        <p role="alert" className="font-bold text-danger">
          {errorText(error)}
        </p>
      )}
      {rows?.map((r) => (
        <div key={r.orderId} className="flex flex-wrap items-center gap-3 border-t border-line pt-2">
          <span className="num text-xl font-bold">#{r.number}</span>
          <span className="num">{formatMoney(r.total)}</span>
          <span className="min-w-0 flex-1 truncate text-ink-soft" dir="ltr">
            {r.lastError ?? t('sending')}
          </span>
          <span className="text-ink-soft">{t('tries', { count: r.attempts })}</span>
          <Button size="sm" disabled={busy !== null} onClick={() => retry(r.orderId)}>
            {busy === r.orderId ? t('retrying') : t('retry')}
          </Button>
        </div>
      ))}
    </section>
  );
}
