'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import { field } from '../lib/text';
import type { CreditCustomer, CreditEntry } from '../types';

type Action = { kind: 'receive' | 'limit' | 'adjust'; customer: CreditCustomer } | null;
const whole = (s: string, signed = false) => (signed ? /^-?\d{1,8}$/ : /^\d{1,8}$/).test(s.trim());

/** Manager: who owes how much, each customer's ledger, money paid back, limits and corrections. */
export function UdharAdmin() {
  const t = useTranslations('udhar');
  const errorText = useErrorText();
  const [accounts, setAccounts] = useState<{ totalOwed: number; customers: CreditCustomer[] } | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [ledger, setLedger] = useState<{ customer: CreditCustomer; entries: CreditEntry[] } | null>(null);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<CreditCustomer[]>([]);
  const [action, setAction] = useState<Action>(null);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    adminApi
      .listCreditAccounts()
      .then((a) => live && setAccounts(a))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [version]);

  useEffect(() => {
    if (!chosen) return;
    let live = true;
    adminApi
      .getLedger(chosen)
      .then((l) => live && setLedger(l))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [chosen, version]);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) return;
    let live = true;
    const timer = setTimeout(() => {
      adminApi
        .searchCustomers(q)
        .then((list) => live && setFound(list))
        .catch(() => live && setFound([]));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [search]);

  const run = async (work: () => Promise<unknown>) => {
    setError(null);
    try {
      await work();
      setAction(null);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e);
    }
  };

  if (!accounts) return <p className="p-10 text-center text-xl">{error ? errorText(error) : t('loading')}</p>;
  const shownLedger = ledger && ledger.customer.id === chosen ? ledger : null;

  return (
    <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-3 sm:p-5 lg:grid-cols-[minmax(320px,1fr)_2fr]">
      <section className="grid content-start gap-3">
        <div className="rounded-2xl bg-topbar p-4 text-white">
          <span className="block text-lg">{t('totalOwed')}</span>
          <b className="num text-3xl">{formatMoney(accounts.totalOwed)}</b>
        </div>
        <Input className={field} placeholder={t('findCustomer')} value={search} onChange={(e) => setSearch(e.target.value)} />
        {search.trim().length >= 2 &&
          found
            .filter((c) => !accounts.customers.some((a) => a.id === c.id))
            .map((c) => (
              <Button key={c.id} size="xs" className="justify-start" onClick={() => setAction({ kind: 'limit', customer: { ...c, balance: c.balance ?? 0, creditLimit: c.creditLimit ?? 0 } })}>
                {t('giveUdhar', { name: c.name })}
              </Button>
            ))}
        {accounts.customers.length === 0 && <p className="p-4 text-center text-lg text-ink-soft">{t('none')}</p>}
        <ul className="grid gap-2">
          {accounts.customers.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setChosen(c.id)}
                aria-current={c.id === chosen ? 'true' : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl border-[1.5px] p-3 text-start ${c.id === chosen ? 'border-go bg-ok-tint ring-2 ring-go/20' : 'border-edge bg-card'}`}
              >
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-lg">{c.name}</b>
                  <span className="num text-ink-soft" dir="ltr">
                    {c.phone}
                  </span>
                </span>
                <span className="text-end">
                  <b className={`num block text-lg ${c.balance > 0 ? 'text-danger' : ''}`}>{formatMoney(c.balance)}</b>
                  <span className="text-sm text-ink-soft">{t('limit', { amount: formatMoney(c.creditLimit) })}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid content-start gap-3">
        {!shownLedger ? (
          <p className="p-10 text-center text-lg text-ink-soft">{t('pick')}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="me-auto text-2xl font-extrabold">
                {shownLedger.customer.name} · <span className="num">{formatMoney(shownLedger.customer.balance)}</span>
              </h2>
              <Button size="xs" variant="go" icon="cash" disabled={shownLedger.customer.balance <= 0} onClick={() => setAction({ kind: 'receive', customer: shownLedger.customer })}>
                {t('receive')}
              </Button>
              <Button size="xs" onClick={() => setAction({ kind: 'limit', customer: shownLedger.customer })}>
                {t('setLimit')}
              </Button>
              <Button size="xs" onClick={() => setAction({ kind: 'adjust', customer: shownLedger.customer })}>
                {t('adjust')}
              </Button>
            </div>
            {shownLedger.entries.length === 0 && <p className="p-6 text-center text-ink-soft">{t('noEntries')}</p>}
            <ul className="grid gap-1">
              {shownLedger.entries.map((e) => (
                <li key={e.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-xl bg-card px-3 py-2 shadow-(--shadow-soft) ring-1 ring-line">
                  <span className="min-w-0">
                    <b className="block">
                      {t(`kind.${e.kind}`)}
                      {e.orderNumber ? ` #${e.orderNumber}` : ''}
                      {e.method ? ` · ${t(`method.${e.method}`)}` : ''}
                    </b>
                    <span className="block truncate text-sm text-ink-soft">
                      {new Date(e.createdAt).toLocaleString()}
                      {e.staffName ? ` · ${e.staffName}` : ''}
                      {e.note ? ` · ${e.note}` : ''}
                    </span>
                  </span>
                  <b className={`num ${e.amount > 0 ? 'text-danger' : 'text-go'}`}>
                    {e.amount > 0 ? '+' : '−'}
                    {formatMoney(Math.abs(e.amount))}
                  </b>
                  <span className="num text-ink-soft">{formatMoney(e.balanceAfter)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {action && (
        <UdharDialog
          action={action}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setAction(null)}
          onSave={(amount, extra) => {
            const id = action.customer.id;
            if (action.kind === 'receive') return run(() => adminApi.receiveCredit(id, { amount, method: extra.method, ...(extra.note && { note: extra.note }) }));
            if (action.kind === 'limit')
              return run(async () => {
                await adminApi.setCreditLimit(id, amount);
                setChosen(id);
                setSearch('');
              });
            return run(() => adminApi.adjustCredit(id, { amount, note: extra.note }));
          }}
        />
      )}
    </div>
  );
}

function UdharDialog({
  action,
  error,
  onCancel,
  onSave,
}: {
  action: NonNullable<Action>;
  error: string | null;
  onCancel: () => void;
  onSave: (amount: number, extra: { method: 'cash' | 'card' | 'bank' | 'wallet'; note: string }) => Promise<void>;
}) {
  const t = useTranslations('udhar');
  const common = useTranslations('common');
  const { kind, customer } = action;
  const [amount, setAmount] = useState(kind === 'limit' ? String(customer.creditLimit) : kind === 'receive' ? String(customer.balance) : '');
  const [method, setMethod] = useState<'cash' | 'card' | 'bank' | 'wallet'>('cash');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = whole(amount, kind === 'adjust') && Number(amount) !== (kind === 'limit' ? -1 : 0) && (kind !== 'adjust' || note.trim().length >= 2);

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-4 rounded-3xl p-6 sm:max-w-md">
        <DialogTitle className="text-2xl font-extrabold">{t(`${kind}Title`, { name: customer.name })}</DialogTitle>
        <p className="text-lg">{t(`${kind}Help`, { amount: formatMoney(customer.balance) })}</p>
        <Input className={`${field} num`} dir="ltr" inputMode="numeric" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
        {kind === 'receive' && (
          <div className="flex gap-2">
            {(['cash', 'card', 'bank', 'wallet'] as const).filter((m) => isFeatureEnabled(`${m}Payment` as const)).map((m) => (
              <Button key={m} size="xs" className="flex-1" variant={m === method ? 'go' : 'outline'} onClick={() => setMethod(m)}>
                {t(`method.${m}`)}
              </Button>
            ))}
          </div>
        )}
        {kind !== 'limit' && <Input className={field} placeholder={t('note')} value={note} onChange={(e) => setNote(e.target.value)} />}
        {error && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button
            variant="go"
            icon="check"
            className="flex-1"
            disabled={busy || !ok}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(Number(amount.trim()), { method, note: note.trim() });
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
