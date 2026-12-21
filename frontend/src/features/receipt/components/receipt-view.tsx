'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Receipt } from '@pos/shared';
import { pickText, type Locale, type LocalizedText } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { useRouter } from '@/i18n/navigation';
import { useErrorText } from '@/lib/use-error-text';
import { getReceipt } from '../api/receipt';

const money = (n: number, currency: string) => `${currency} ${Math.round(n).toLocaleString('en-US')}`;

/** English name, with the Urdu (or other) name under it when it differs. */
function DishName({ text, locale }: { text: LocalizedText; locale: string }) {
  const en = pickText(text, 'en');
  const local = locale === 'en' ? null : pickText(text, locale as Locale, 'ur');
  return (
    <>
      <span className="block">{en}</span>
      {local && local !== en && (
        <span className="block" dir="rtl" lang={locale}>
          {local}
        </span>
      )}
    </>
  );
}

/**
 * The bill as a page sized for 80 mm thermal paper. Print uses the browser's print dialog,
 * so it works with any printer and prints Urdu correctly.
 */
export function ReceiptView({ orderId }: { orderId: string }) {
  const t = useTranslations('receipt');
  const locale = useLocale();
  const router = useRouter();
  const errorText = useErrorText();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let live = true;
    getReceipt(orderId)
      .then((r) => live && setReceipt(r))
      .catch((e: unknown) => live && setError(e));
    return () => {
      live = false;
    };
  }, [orderId]);

  return (
    <div className="flex flex-1 flex-col items-center gap-4 overflow-auto bg-paper p-3 sm:p-6 print:block print:bg-white print:p-0">
      <style>{'@page { size: 80mm auto; margin: 3mm; } @media print { body { background: white; } }'}</style>
      <div className="flex gap-3 print:hidden">
        <Button icon="back" onClick={() => router.back()}>
          {t('back')}
        </Button>
        <Button variant="go" icon="check" disabled={!receipt} onClick={() => window.print()}>
          {t('print')}
        </Button>
      </div>

      {error ? (
        <Notice className="w-full max-w-md">{errorText(error)}</Notice>
      ) : !receipt ? (
        <p className="text-xl text-ink-soft">{t('loading')}</p>
      ) : (
        <article dir="ltr" className="w-[80mm] bg-white p-3 font-mono text-[13px] leading-snug text-black shadow-(--shadow-lift) ring-1 ring-line print:w-full print:ring-0 print:shadow-none">
          <header className="text-center">
            <h1 className="text-lg font-bold">{receipt.restaurant}</h1>
            {receipt.address && <p>{receipt.address}</p>}
            {receipt.phone && <p>{receipt.phone}</p>}
            {receipt.taxNumber && <p>NTN {receipt.taxNumber}</p>}
          </header>
          <hr className="my-2 border-dashed border-black" />
          <p className="flex justify-between">
            <span>#{receipt.number}</span>
            <span>{receipt.where}</span>
          </p>
          <p>{receipt.at}</p>
          {receipt.customer && (
            <p>
              {receipt.customer.name} · {receipt.customer.phone}
              {receipt.customer.address && <span className="block">{receipt.customer.address}</span>}
            </p>
          )}
          <hr className="my-2 border-dashed border-black" />
          <ul className="space-y-1">
            {receipt.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span className="min-w-0">
                  <span className="flex gap-1">
                    <span>{l.quantity} x</span>
                    <span>
                      <DishName text={l.name} locale={locale} />
                    </span>
                  </span>
                  {l.choices.length > 0 && <span className="block ps-4 text-[12px]">+ {l.choices.map((c) => pickText(c, 'en')).join(', ')}</span>}
                  {l.dealItems?.map((d, j) => (
                    <span key={j} className="block ps-4 text-[12px]">
                      - {d.quantity * l.quantity} x {pickText(d.name, 'en')}
                    </span>
                  ))}
                </span>
                <span className="shrink-0">{money(l.unitPrice * l.quantity, receipt.currency)}</span>
              </li>
            ))}
          </ul>
          <hr className="my-2 border-dashed border-black" />
          <Row label={t('subtotal')} value={money(receipt.subtotal, receipt.currency)} />
          {receipt.discount > 0 && <Row label={receipt.discountLabel ?? t('discount')} value={`- ${money(receipt.discount, receipt.currency)}`} />}
          {receipt.tax > 0 && <Row label={receipt.taxLabel ?? t('tax')} value={money(receipt.tax, receipt.currency)} />}
          <Row label={t('total')} value={money(receipt.total, receipt.currency)} strong />
          {receipt.payment ? (
            <>
              <Row label={t('paidBy', { method: receipt.payment.method })} value={money(receipt.payment.received, receipt.currency)} />
              {receipt.payment.change > 0 && <Row label={t('change')} value={money(receipt.payment.change, receipt.currency)} />}
            </>
          ) : (
            <p className="mt-2 text-center font-bold">{t('notPaid')}</p>
          )}
          {receipt.fiscalNumber && <p className="mt-2 text-center">
              {receipt.fiscalLabel ?? 'Invoice'} {receipt.fiscalNumber}
            </p>}
          <hr className="my-2 border-dashed border-black" />
          <p className="text-center">{receipt.footer}</p>
        </article>
      )}
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p className={strong ? 'flex justify-between text-base font-bold' : 'flex justify-between'}>
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );
}
