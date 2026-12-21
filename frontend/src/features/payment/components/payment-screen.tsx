'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled } from '@pos/shared/config';
import type { Locale } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { getOrder, leadingFor, names, type ServerOrder } from '@/features/order';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { useErrorText } from '@/lib/use-error-text';
import { cn } from '@/lib/utils';
import { payOrder } from '../api/pay';

type Method = 'cash' | 'bank' | 'wallet' | 'card';

/** Order on screen, the icon, and the colour of each way to pay. Only those switched on in pos.config.ts show. */
const METHODS: { id: Method; icon: IconName; tone: string }[] = [
  { id: 'cash', icon: 'cash', tone: 'text-ready bg-ready-tint' },
  { id: 'bank', icon: 'bank', tone: 'text-info bg-info-tint' },
  { id: 'wallet', icon: 'phone', tone: 'text-go bg-ok-tint' },
  { id: 'card', icon: 'tag', tone: 'text-ink bg-line/60' },
];

/** The method name in the other script, as a helper line (Urdu under English, English under Urdu). */
const OTHER_NAME: Record<'en' | 'ur', Record<Method, string>> = {
  en: { cash: 'Cash', bank: 'Bank', wallet: 'Easypaisa', card: 'Card' },
  ur: { cash: 'نقد', bank: 'بینک', wallet: 'ایزی پیسہ', card: 'کارڈ' },
};

/**
 * Take payment: one screen, three big choices, one green button.
 *  - Cash is picked already, so the most common case is a single tap on Confirm.
 *  - The amount to pay is the biggest thing on the screen, and the Confirm button repeats it.
 *  - Nothing is charged here: the cashier records how the money came in and the bill closes.
 */
export function PaymentScreen({ orderId }: { orderId: string }) {
  const t = useTranslations('payment');
  const tr = useTranslations();
  const locale = useLocale() as Locale;
  const errorText = useErrorText();
  const methods = METHODS.filter((m) => isFeatureEnabled(`${m.id}Payment` as const));

  const [order, setOrder] = useState<ServerOrder | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [method, setMethod] = useState<Method | null>(methods[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ amount: number; method: Method } | null>(null);

  const load = useCallback(async () => {
    try {
      setOrder(await getOrder(orderId));
      setLoadError(null);
    } catch (e) {
      setLoadError(e);
    }
  }, [orderId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading the bill once on open
    void load();
  }, [load]);

  const confirm = async () => {
    if (!order || !method) return;
    setBusy(true);
    setError(null);
    try {
      const res = await payOrder(order.id, method, order.total);
      setPaid({ amount: res.total, method });
    } catch (e) {
      if (e instanceof ApiError && (e.code === 'ORDER_CHANGED' || e.code === 'ALREADY_PAID')) {
        await load();
        if (e.code === 'ORDER_CHANGED') setError(t('changed'));
      } else {
        setError(errorText(e));
      }
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <div className="p-4 sm:p-6">
        <Notice action={<Button size="sm" onClick={() => void load()}>{tr('common.tryAgain')}</Button>}>{errorText(loadError)}</Notice>
      </div>
    );
  }
  if (!order) return <PaymentSkeleton />;

  const where = order.type === 'dine_in' ? tr('order.table', { table: order.tableNo ?? 0 }) : tr(order.type === 'takeaway' ? 'tables.takeaway' : 'tables.delivery');
  const backHref = order.type === 'dine_in' ? `/order/${order.tableNo}` : `/order/${order.type}?id=${order.id}`;

  if (paid || order.status === 'paid') {
    return <PaidView orderId={order.id} where={where} number={order.number} amount={paid?.amount ?? order.total} method={paid?.method ?? null} />;
  }

  if (order.status === 'void') {
    return (
      <div className="mx-auto w-full max-w-xl p-4 sm:p-6">
        <Notice action={<Button asChild size="sm"><Link href="/tables">{t('next')}</Link></Button>}>{t('cancelled')}</Notice>
      </div>
    );
  }

  const other = OTHER_NAME[locale === 'en' ? 'ur' : 'en'];
  const lines = order.lines.filter((l) => l.status !== 'void');

  return (
    <div className="flex-1 overflow-auto">
      <div className="mx-auto grid w-full max-w-6xl gap-4 p-3 pb-8 sm:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:items-start lg:gap-6">
        {/* ── Choose and confirm ─────────────────────────────── */}
        <section className="grid gap-4 lg:order-2" aria-labelledby="pay-how">
          <div className="relative overflow-hidden rounded-3xl bg-topbar px-5 py-5 text-white shadow-(--shadow-lift) sm:px-7 sm:py-6">
            <span aria-hidden className="pointer-events-none absolute -end-10 -top-12 size-44 rounded-full bg-go/35 blur-2xl" />
            <p className="flex flex-wrap items-baseline gap-x-3 text-base font-bold text-white/75 sm:text-lg">
              <span>{t('toPay')}</span>
              <span className="num text-sm font-semibold text-white/60">
                {where} · #{order.number}
              </span>
            </p>
            <p className="num mt-1 text-[2.75rem] leading-none font-extrabold tracking-tight sm:text-6xl">{formatMoney(order.total)}</p>
          </div>

          <h2 id="pay-how" className="px-1 text-xl font-extrabold text-ink sm:text-2xl">
            {t('howPaying')}
          </h2>
          <div role="radiogroup" aria-labelledby="pay-how" className={cn('grid gap-3', methods.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
            {methods.map((m) => {
              const on = method === m.id;
              const label = t(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={busy}
                  onClick={() => setMethod(m.id)}
                  className={cn(
                    'relative flex min-h-20 items-center gap-4 rounded-2xl p-4 text-start outline-none transition-[transform,box-shadow,background-color] duration-150 sm:min-h-44 sm:flex-col sm:items-start sm:justify-start sm:p-5',
                    'focus-visible:ring-4 focus-visible:ring-info/40 active:scale-[0.98]',
                    on ? 'bg-card shadow-(--shadow-lift) ring-[3px] ring-go' : 'bg-card shadow-(--shadow-soft) ring-1 ring-line hover:ring-edge',
                  )}
                >
                  <span className={cn('grid size-14 shrink-0 place-items-center rounded-2xl sm:size-16', m.tone)}>
                    <Icon name={m.icon} size={30} stroke={2.2} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col sm:flex-none">
                    <span className={cn('text-2xl font-extrabold text-ink', leadingFor(label))}>{label}</span>
                    {other[m.id] !== label && <span className={cn('text-base text-ink-soft', leadingFor(other[m.id]))}>{other[m.id]}</span>}
                    <span className="mt-0.5 text-sm text-ink-soft">{t(`${m.id}Hint`)}</span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full transition-colors sm:absolute sm:end-4 sm:top-4',
                      on ? 'bg-go text-white' : 'bg-paper text-transparent ring-2 ring-line',
                    )}
                  >
                    <Icon name="check" size={18} stroke={3.5} />
                  </span>
                </button>
              );
            })}
          </div>

          {error && <Notice>{error}</Notice>}

          <Button variant="go" size="lg" icon="check" className="min-h-20 w-full text-2xl" disabled={!method || busy || lines.length === 0} onClick={() => void confirm()}>
            {busy ? t('saving') : method ? t('confirm', { amount: formatMoney(order.total) }) : t('pickFirst')}
          </Button>
          <Button asChild variant="outline" className="w-full sm:w-auto sm:justify-self-start">
            <Link href={backHref}>
              <Icon name="back" className="rtl:rotate-180" /> {t('backToOrder')}
            </Link>
          </Button>
        </section>

        {/* ── The bill ───────────────────────────────────────── */}
        <section className="rounded-3xl bg-card p-5 shadow-(--shadow-soft) ring-1 ring-line sm:p-6 lg:order-1" aria-labelledby="pay-bill">
          <h2 id="pay-bill" className="flex items-baseline justify-between gap-3 border-b-2 border-line pb-3 text-2xl font-extrabold text-ink">
            {t('bill')}
            <span className="text-base font-semibold text-ink-soft">{tr('order.items', { count: lines.reduce((n, l) => n + l.quantity, 0) })}</span>
          </h2>
          <ul className="divide-y divide-dashed divide-line">
            {lines.map((l) => {
              const { main } = names(l.name, locale);
              const extras = l.choices.map((c) => names(c.name, locale).main).join(', ');
              return (
                <li key={l.id} className="flex items-start justify-between gap-3 py-3 text-lg">
                  <span className="min-w-0">
                    <span className="num me-1.5 font-extrabold text-ink">{l.quantity}×</span>
                    <span className={cn('text-ink', leadingFor(main))}>{main}</span>
                    {extras && <span className={cn('block text-sm text-ink-soft', leadingFor(extras))}>{extras}</span>}
                  </span>
                  <span className="num shrink-0 font-bold text-ink">{formatMoney(l.unitPrice * l.quantity)}</span>
                </li>
              );
            })}
          </ul>
          <dl className="mt-2 grid gap-1.5 border-t-2 border-line pt-3 text-base text-ink-soft">
            {(order.discount || (order.tax ?? 0) > 0) && <Row label={t('subtotal')} value={formatMoney(order.subtotal)} />}
            {order.discount && <Row label={t('discount')} value={`− ${formatMoney(order.discount.amount)}`} />}
            {(order.tax ?? 0) > 0 && <Row label={t('tax')} value={formatMoney(order.tax ?? 0)} />}
            <div className="mt-1 flex items-baseline justify-between gap-3 text-ink">
              <dt className="text-xl font-extrabold">{tr('common.total')}</dt>
              <dd className="num text-2xl font-extrabold">{formatMoney(order.total)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt>{label}</dt>
      <dd className="num font-semibold">{value}</dd>
    </div>
  );
}

/** After paying: a clear "done", what was recorded, and the two next steps. */
function PaidView({ orderId, where, number, amount, method }: { orderId: string; where: string; number: number; amount: number; method: Method | null }) {
  const t = useTranslations('payment');
  return (
    <div className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-6">
      <div role="status" className="grid w-full max-w-lg justify-items-center gap-5 rounded-3xl bg-card px-6 py-9 text-center shadow-(--shadow-lift) ring-1 ring-line sm:px-10 sm:py-12">
        <span className="grid size-24 place-items-center rounded-full bg-ready text-white shadow-(--shadow-lift) ring-8 ring-ready-tint animate-in duration-300 zoom-in-50">
          <Icon name="check" size={52} stroke={3.5} />
        </span>
        <div className="grid gap-1">
          <h2 className="text-3xl font-extrabold text-ink sm:text-4xl">{t('paidTitle')}</h2>
          <p className="text-xl text-ink">{method ? t('paidBy', { amount: formatMoney(amount), method: t(method) }) : t('alreadyPaid')}</p>
          <p className="num text-base text-ink-soft">
            {where} · #{number}
          </p>
        </div>
        <div className="grid w-full gap-3 sm:grid-cols-2">
          {isFeatureEnabled('receiptPrinting') && (
            <Button asChild size="lg">
              <Link href={`/receipt/${orderId}`}>
                <Icon name="printer" /> {t('printBill')}
              </Link>
            </Button>
          )}
          <Button asChild variant="go" size="lg" className={cn(!isFeatureEnabled('receiptPrinting') && 'sm:col-span-2')}>
            <Link href="/tables">
              {t('next')} <Icon name="send" className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function PaymentSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4 p-3 sm:p-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:gap-6">
      <Skeleton className="h-80 rounded-3xl lg:order-1" />
      <div className="grid gap-4 lg:order-2">
        <Skeleton className="h-32 rounded-3xl" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
        <Skeleton className="h-20 rounded-2xl" />
      </div>
    </div>
  );
}
