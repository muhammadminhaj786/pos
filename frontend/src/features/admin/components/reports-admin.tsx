'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { businessDate } from '@pos/shared';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import { field, localName } from '../lib/text';
import type { DayClose, DayCloseStatus } from '../types';
import { UnsentInvoices } from './unsent-invoices';

const { timeZone, dayStartsAtHour } = posConfig.business;
const todayDate = () => businessDate(new Date(), timeZone, dayStartsAtHour);
const shiftDate = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const wholeRupees = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : null);

/** Manager: one business day's sales, and closing the day (cash expected vs counted). */
export function ReportsAdmin() {
  const t = useTranslations('reports');
  const errorText = useErrorText();
  const [date, setDate] = useState(todayDate);
  const [data, setData] = useState<{ date: string; status: DayCloseStatus; closes: DayClose[] } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([adminApi.getDayClose(date), adminApi.listDayCloses()])
      .then(([status, closes]) => live && setData({ date, status, closes }))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [date, version]);

  const isToday = date === todayDate();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setDate((d) => shiftDate(d, -1))}>
          {t('dayBefore')}
        </Button>
        <Input type="date" className={`${field} num w-48`} dir="ltr" value={date} max={todayDate()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <Button size="sm" disabled={isToday} onClick={() => setDate((d) => shiftDate(d, 1))}>
          {t('dayAfter')}
        </Button>
        {!isToday && (
          <Button size="sm" onClick={() => setDate(todayDate())}>
            {t('today')}
          </Button>
        )}
        <span className="ms-auto text-ink-soft">{t('dayStartsAt', { hour: dayStartsAtHour })}</span>
      </div>
      {isFeatureEnabled('taxIntegration') && <UnsentInvoices />}

      {error !== null && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{errorText(error)}</p>}
      {!data || data.date !== date ? (
        <p className="p-10 text-center text-xl">{t('loading')}</p>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_26rem]">
          <DayReport status={data.status} />
          <div className="grid content-start gap-4">
            <CloseDayPanel key={date} status={data.status} onClosed={() => setVersion((v) => v + 1)} />
            <PastCloses closes={data.closes} onPick={setDate} />
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line">
      <div className="text-ink-soft">{label}</div>
      <div className={`num text-3xl font-extrabold ${tone === 'bad' ? 'text-danger' : tone === 'good' ? 'text-ready' : ''}`}>{value}</div>
    </div>
  );
}

function DayReport({ status }: { status: DayCloseStatus }) {
  const t = useTranslations('reports');
  const locale = useLocale();
  const s = status.summary;
  // A method shows when it is switched on in pos.config.ts, or when some bill in this report used it.
  const methods = (['cash', 'card', 'bank', 'wallet', 'credit'] as const).filter((m) => s.byMethod[m].count > 0 || (m !== 'credit' && isFeatureEnabled(`${m}Payment` as const)));
  const maxHour = Math.max(1, ...s.byHour.map((h) => h.amount));

  return (
    <div className="grid content-start gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={t('sales')} value={formatMoney(s.sales)} />
        <Stat label={t('orders')} value={String(s.orders)} />
        <Stat label={t('average')} value={formatMoney(s.average)} />
      </div>
      {(s.discounts > 0 || s.tax > 0) && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label={t('beforeDiscount')} value={formatMoney(s.gross)} />
          <Stat label={t('discounts')} value={formatMoney(s.discounts)} />
          <Stat label={t('tax')} value={formatMoney(s.tax)} />
        </div>
      )}

      <section className="grid gap-3 rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xl font-extrabold">{t('howPaid')}</h3>
          <ul className="grid gap-1 text-lg">
            {methods.map((m) => (
              <li key={m} className="flex justify-between gap-3">
                <span>
                  {t(`method.${m}`)} <span className="num text-ink-soft">×{s.byMethod[m].count}</span>
                </span>
                <b className="num">{formatMoney(s.byMethod[m].amount)}</b>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-xl font-extrabold">{t('orderTypes')}</h3>
          <ul className="grid gap-1 text-lg">
            {(['dine_in', 'takeaway', 'delivery'] as const).map((k) => (
              <li key={k} className="flex justify-between gap-3">
                <span>
                  {t(`type.${k}`)} <span className="num text-ink-soft">×{s.byType[k].count}</span>
                </span>
                <b className="num">{formatMoney(s.byType[k].amount)}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line">
        <h3 className="mb-2 text-xl font-extrabold">{t('topItems')}</h3>
        {s.topItems.length === 0 ? (
          <p className="text-ink-soft">{t('noSales')}</p>
        ) : (
          <ol className="grid gap-1 text-lg">
            {s.topItems.map((it) => (
              <li key={it.menuItemId} className="flex justify-between gap-3">
                <span>
                  <span className="num font-extrabold">{it.quantity}×</span> {localName(it.name, locale)}
                </span>
                <b className="num">{formatMoney(it.amount)}</b>
              </li>
            ))}
          </ol>
        )}
      </section>

      {s.byHour.length > 0 && (
        <section className="rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line">
          <h3 className="mb-2 text-xl font-extrabold">{t('byHour')}</h3>
          <ul className="grid gap-1">
            {s.byHour.map((h) => (
              <li key={h.hour} className="flex items-center gap-3">
                <span className="num w-14 text-end">{String(h.hour).padStart(2, '0')}:00</span>
                <span className="h-5 rounded bg-go" style={{ width: `${Math.max(2, (h.amount / maxHour) * 70)}%` }} aria-hidden />
                <span className="num whitespace-nowrap text-ink-soft">{formatMoney(h.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-1 rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line text-lg">
        <p>{t('voidOrders', { count: s.voids.orders, amount: formatMoney(s.voids.ordersValue) })}</p>
        <p>{t('voidLines', { count: s.voids.lines, amount: formatMoney(s.voids.linesValue) })}</p>
        {s.open.count > 0 && <p className="font-bold">{t('openNow', { count: s.open.count, amount: formatMoney(s.open.amount) })}</p>}
      </section>
    </div>
  );
}

function CloseDayPanel({ status, onClosed }: { status: DayCloseStatus; onClosed: () => void }) {
  const t = useTranslations('reports');
  const errorText = useErrorText();
  const [opening, setOpening] = useState('0');
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [withOpen, setWithOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  if (status.closed) {
    const c = status.closed;
    return (
      <section className="grid gap-2 rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line text-lg">
        <h3 className="text-xl font-extrabold">{t('closedTitle')}</h3>
        <p className="text-ink-soft">{t('closedBy', { name: c.closedByName, time: new Date(c.closedAt).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }) })}</p>
        <Row label={t('expected')} value={formatMoney(c.expectedCash)} />
        <Row label={t('counted')} value={formatMoney(c.countedCash)} />
        <Difference amount={c.difference} />
        {c.note && <p className="rounded-xl bg-paper p-2">{c.note}</p>}
      </section>
    );
  }

  const openingNum = wholeRupees(opening);
  const countedNum = wholeRupees(counted);
  const expected = (openingNum ?? 0) + status.cashSales + status.udharCash;
  const openCount = status.summary.open.count;
  const ready = openingNum !== null && countedNum !== null && (openCount === 0 || withOpen);

  const close = async () => {
    setBusy(true);
    setError(null);
    try {
      await adminApi.closeDay({ date: status.date, openingCash: openingNum ?? 0, countedCash: countedNum ?? 0, note: note.trim() || undefined, closeWithOpenOrders: withOpen });
      onClosed();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="grid gap-3 rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line text-lg">
      <h3 className="text-xl font-extrabold">{t('closeTitle')}</h3>
      <Row label={t('cashSales')} value={formatMoney(status.cashSales)} />
      {status.udharCash > 0 && <Row label={t('udharCash')} value={formatMoney(status.udharCash)} />}
      <label className="grid gap-1 font-bold">
        {t('openingCash')}
        <Input className={`${field} num`} dir="ltr" inputMode="numeric" value={opening} onChange={(e) => setOpening(e.target.value)} />
      </label>
      <Row label={t('expected')} value={formatMoney(expected)} />
      <label className="grid gap-1 font-bold">
        {t('countedCash')}
        <Input className={`${field} num`} dir="ltr" inputMode="numeric" value={counted} onChange={(e) => setCounted(e.target.value)} />
      </label>
      {countedNum !== null && <Difference amount={countedNum - expected} />}
      <label className="grid gap-1 font-bold">
        {t('note')}
        <Input className={field} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {openCount > 0 && (
        <label className="flex items-start gap-3 rounded-xl bg-warn-tint p-3 font-bold text-ink">
          <input type="checkbox" className="mt-1 size-6" checked={withOpen} onChange={(e) => setWithOpen(e.target.checked)} />
          {t('closeWithOpen', { count: openCount })}
        </label>
      )}
      {error !== null && <p className="rounded-xl bg-danger-tint p-3 font-bold text-danger">{errorText(error)}</p>}
      <Button variant="go" icon="check" disabled={busy || !ready} onClick={close}>
        {t('closeButton')}
      </Button>
      <p className="text-base text-ink-soft">{t('closeHelp')}</p>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span>{label}</span>
      <b className="num">{value}</b>
    </div>
  );
}

function Difference({ amount }: { amount: number }) {
  const t = useTranslations('reports');
  const text = amount === 0 ? t('exact') : amount < 0 ? t('short', { amount: formatMoney(-amount) }) : t('over', { amount: formatMoney(amount) });
  return <p className={`rounded-xl p-2 text-center font-extrabold ${amount === 0 ? 'bg-ok-tint text-ink' : 'bg-danger-tint text-danger'}`}>{text}</p>;
}

function PastCloses({ closes, onPick }: { closes: DayClose[]; onPick: (date: string) => void }) {
  const t = useTranslations('reports');
  if (closes.length === 0) return null;
  return (
    <section className="rounded-2xl bg-card p-4 shadow-(--shadow-soft) ring-1 ring-line">
      <h3 className="mb-2 text-xl font-extrabold">{t('pastCloses')}</h3>
      <ul className="grid gap-1">
        {closes.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onPick(c.date)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 text-start hover:bg-paper">
              <span className="num">{c.date}</span>
              <span className={`num font-bold ${c.difference < 0 ? 'text-danger' : ''}`}>
                {c.difference === 0 ? t('exact') : `${c.difference > 0 ? '+' : '−'}${formatMoney(Math.abs(c.difference))}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
