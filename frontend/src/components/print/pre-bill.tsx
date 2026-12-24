'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { posConfig, restaurantName } from '@pos/shared/config';
import { pickText } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import type { SlipData } from '@/lib/offline/slip';

export type { SlipData, SlipLine } from '@/lib/offline/slip';

const n = (v: number) => Math.round(v).toLocaleString('en-US');
const two = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (v: number) => String(v).padStart(2, '0');
const date = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const time24 = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const time12 = (d: Date) => {
  const h = d.getHours() % 12 || 12;
  return `${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'am' : 'pm'}`;
};
const TYPE_LABEL = { dine_in: 'Dine-In', takeaway: 'Takeaway', delivery: 'Delivery' } as const;

function PrintedAt({ at }: { at: Date }) {
  return (
    <p className="flex justify-between text-[11px]">
      <span>Print Date: {date(at)}</span>
      <span>Print Time: {time24(at)}</span>
    </p>
  );
}

function Field({ label, children, big }: { label: string; children: ReactNode; big?: boolean }) {
  return (
    <p className={big ? 'flex gap-2 text-[15px] font-bold' : 'flex gap-2'}>
      <span className="w-[6.5em] shrink-0 font-bold">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/**
 * The "Pre Bill" slip, laid out like the thermal slips restaurants already hand out:
 * print time · black "Pre Bill" bar · boxed order type · order details · Description / Qty / Rate / Amount ·
 * number of items and total quantity · Net Amount · print time again.
 * Sized for 80 mm paper and printed through the browser's print dialog, so it works with any printer
 * and needs no internet (the page is already on the tablet).
 */
export function PreBillSlip({ data, printedAt }: { data: SlipData; printedAt: Date }) {
  const qty = data.lines.reduce((s, l) => s + l.quantity, 0);
  const gross = data.lines.reduce((s, l) => s + l.rate * l.quantity, 0);
  const taken = new Date(data.at);
  return (
    <article dir="ltr" lang="en" className="pre-bill w-[80mm] bg-white px-3 py-2 text-[12.5px] leading-snug text-black shadow-(--shadow-lift) ring-1 ring-line print:w-full print:shadow-none print:ring-0">
      <PrintedAt at={printedAt} />
      <hr className="my-1.5 border-black/40" />
      <p className="text-center text-[13px] font-bold">{restaurantName('en')}</p>
      {posConfig.receipt.address && <p className="text-center text-[11px]">{posConfig.receipt.address}</p>}
      {posConfig.receipt.phone && <p className="text-center text-[11px]">{posConfig.receipt.phone}</p>}
      <p className="mt-2 bg-black py-0.5 text-center text-[14px] font-bold text-white [print-color-adjust:exact]">Pre Bill</p>
      <p className="mt-1 border-2 border-black py-1 text-center text-[17px] font-extrabold">{TYPE_LABEL[data.type]}</p>
      {data.offline && <p className="mt-1 border border-dashed border-black py-0.5 text-center text-[11px] font-bold">OFFLINE ORDER · NOT SENT YET</p>}
      <div className="mt-2 space-y-0.5">
        <Field label="Order No:" big>
          {data.orderNo}
        </Field>
        {data.type === 'dine_in' && data.tableNo !== undefined && <Field label="Table No:">Table {data.tableNo}</Field>}
        <Field label="Waiter :">{data.waiter}</Field>
        <Field label="Date & Time:">
          {date(taken)}&nbsp;&nbsp;&nbsp;{time12(taken)}
        </Field>
        <Field label="User:">{data.user}</Field>
        {data.customer && (
          <Field label="Customer:">
            {data.customer.name} · {data.customer.phone}
            {data.customer.address && <span className="block">{data.customer.address}</span>}
          </Field>
        )}
      </div>

      <table className="mt-2 w-full border-collapse">
        <thead>
          <tr className="border-y-2 border-black text-[12.5px]">
            <th className="py-1 text-start font-bold">Description</th>
            <th className="w-[2.2em] py-1 text-end font-bold">Qty</th>
            <th className="w-[3.8em] py-1 text-end font-bold">Rate</th>
            <th className="w-[4.6em] py-1 text-end font-bold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {data.lines.map((l, i) => (
            <tr key={i} className="align-top">
              <td className="py-1 pe-1 uppercase">
                {pickText(l.name, 'en')}
                {l.extra && <span className="block text-[11px] normal-case">({l.extra})</span>}
              </td>
              <td className="py-1 text-end">{l.quantity}</td>
              <td className="py-1 text-end">{n(l.rate)}</td>
              <td className="py-1 text-end">{n(l.rate * l.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <hr className="mt-1 border-black/50" />
      <p className="flex items-baseline justify-between gap-1 py-1">
        <span>No. Of Item&nbsp;&nbsp;{data.lines.length}</span>
        <span>Total&nbsp;&nbsp;{qty}</span>
        <span className="font-bold">{two(gross)}</span>
      </p>
      {!!data.discount && (
        <p className="flex justify-between">
          <span>Discount</span>
          <span>- {n(data.discount)}</span>
        </p>
      )}
      {!!data.tax && (
        <p className="flex justify-between">
          <span>{posConfig.tax.label}</span>
          <span>{n(data.tax)}</span>
        </p>
      )}
      <hr className="border-black/50" />
      <p className="flex justify-between px-6 py-1.5 text-[16px] font-extrabold">
        <span>Net Amount</span>
        <span>{n(data.net)}</span>
      </p>
      <hr className="border-dashed border-black/60" />
      <p className="py-1 text-center text-[11.5px]">You can get your final bill after payment.</p>
      <PrintedAt at={printedAt} />
    </article>
  );
}

/**
 * Full-screen slip with Print and Done. While it is open, printing prints only the slip
 * (globals.css → body.pos-printing-slip).
 */
export function PreBillSheet({ data, title, note, onDone }: { data: SlipData; title: string; note?: ReactNode; onDone: () => void }) {
  const t = useTranslations('offline');
  const [printedAt, setPrintedAt] = useState(() => new Date());
  useEffect(() => {
    document.body.classList.add('pos-printing-slip');
    return () => document.body.classList.remove('pos-printing-slip');
  }, []);

  const print = () => {
    setPrintedAt(new Date());
    // Let React paint the new print time first.
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  // Only ever opened by a tap, so the page is already in the browser.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div id="pos-slip-print" role="dialog" aria-modal aria-label={title} className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-paper print:static print:block print:overflow-visible print:bg-white">
      <style>{'@page { size: 80mm auto; margin: 2mm; }'}</style>
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-topbar px-3 py-2.5 text-white print:hidden">
        <button type="button" onClick={onDone} className="flex min-h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 font-bold hover:bg-white/15">
          <Icon name="back" size={20} className="rtl:rotate-180" /> {t('backToOrders')}
        </button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h2>
      </div>
      <div className="flex flex-1 flex-col items-center gap-4 p-4 print:block print:p-0">
        {note && <div className="w-full max-w-md print:hidden">{note}</div>}
        <div className="flex gap-3 print:hidden">
          <Button variant="go" icon="printer" onClick={print}>
            {t('printSlip')}
          </Button>
          <Button variant="outline" icon="check" onClick={onDone}>
            {t('done')}
          </Button>
        </div>
        <PreBillSlip data={data} printedAt={printedAt} />
      </div>
    </div>,
    document.body,
  );
}
