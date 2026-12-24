'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import type { Locale } from '@pos/shared/i18n';
import type { MenuItem } from '@pos/shared/schemas';
import { PreBillSheet, type SlipData } from '@/components/print/pre-bill';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { Link } from '@/i18n/navigation';
import { deviceName } from '@/lib/offline/device';
import { loadMenu, type CachedMenu } from '@/lib/offline/menu-cache';
import { network } from '@/lib/offline/network';
import { outbox, type OutboxEntry } from '@/lib/offline/outbox';
import { getSessionStaff } from '@/lib/session';
import { cn } from '@/lib/utils';
import { CategoryRail } from '@/features/order/components/category-rail';
import { CustomerDialog } from '@/features/order/components/customer-dialog';
import { ItemCard } from '@/features/order/components/item-card';
import { ItemOptionsDialog } from '@/features/order/components/item-options-dialog';
import { choiceText } from '@/features/order/components/order-panel';
import { useBackCloses } from '@/features/order/hooks/use-back-closes';
import { useCart } from '@/features/order/hooks/use-cart';
import { leadingFor, names } from '@/features/order/lib/names';
import { cartOutboxLines, orderSlip } from '@/features/order/lib/slip';
import type { CustomerDraft, OrderTarget } from '@/features/order/types';

const EMPTY: OutboxEntry[] = [];
const useNet = () => useSyncExternalStore(network.subscribe, network.get, () => 'online' as const);
const useOutbox = () => useSyncExternalStore(outbox.subscribe, outbox.list, () => EMPTY);

/**
 * "/ur/order/5" → table 5, "/ur/order/takeaway" → takeaway. The tablet lands here with ?from= when it
 * tried to open a screen without internet (public/sw.js), so the waiter goes straight to that table.
 */
function targetFrom(path: string | null): OrderTarget | null {
  const m = path?.match(/\/order\/([^/?#]+)/);
  if (!m) return null;
  if (/^\d{1,3}$/.test(m[1]) && Number(m[1]) > 0 && isFeatureEnabled('dineIn')) return { type: 'dine_in', tableNo: Number(m[1]) };
  if (m[1] === 'takeaway' && isFeatureEnabled('takeaway')) return { type: 'takeaway' };
  if (m[1] === 'delivery' && isFeatureEnabled('delivery')) return { type: 'delivery' };
  return null;
}

/**
 * Offline mode: take orders with no internet at all. Uses the menu saved on this tablet,
 * saves each order on the tablet, prints the Pre Bill slip, and the app sends the orders to the
 * server by itself once the connection is back (lib/offline/sync.ts).
 */
export function OfflineOrderScreen() {
  const t = useTranslations();
  const net = useNet();
  const entries = useOutbox();
  /** Read once in the browser: the saved menu, and the table the tablet was trying to open. */
  const [boot, setBoot] = useState<{ menu: CachedMenu | null; savedAt: string | null; from: OrderTarget | null } | null>(null);
  /** undefined = still the table from the URL; null = picking a table. */
  const [picked, setPicked] = useState<OrderTarget | null | undefined>(undefined);
  const [slip, setSlip] = useState<SlipData | null>(null);

  useEffect(() => {
    const saved = loadMenu();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage and the URL exist only in the browser
    setBoot({ menu: saved?.menu ?? null, savedAt: saved?.savedAt ?? null, from: targetFrom(new URLSearchParams(window.location.search).get('from')) });
  }, []);

  const menu = boot?.menu ?? null;
  const target = picked === undefined ? (boot?.from ?? null) : picked;
  const setTarget = (next: OrderTarget | null) => setPicked(next);
  const pending = entries.filter((e) => e.state === 'pending');
  const offline = net === 'offline';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pt-3 sm:px-4">
        {offline ? (
          <Notice tone="warning" title={t('offline.screenOfflineTitle')}>
            {t('offline.screenOfflineHint')}
          </Notice>
        ) : (
          <Notice tone="success" title={t('offline.screenOnlineTitle')}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {pending.length > 0 ? t('offline.screenOnlineSending', { count: pending.length }) : t('offline.screenOnlineHint')}
              <Link href="/tables" className="font-bold text-go underline underline-offset-4">
                {t('offline.backToTables')}
              </Link>
            </span>
          </Notice>
        )}
      </div>

      {!boot ? null : !menu || menu.items.length === 0 ? (
        <EmptyState emoji="📋" title={t('offline.noMenuTitle')} hint={t('offline.noMenuHint')} className="flex-1 content-center" />
      ) : !target ? (
        <TargetPicker pending={pending} onPick={setTarget} menuSavedAt={boot.savedAt} />
      ) : (
        <OfflineOrder
          key={target.type === 'dine_in' ? `t${target.tableNo}` : target.type}
          menu={menu}
          target={target}
          onBack={() => setTarget(null)}
          onSaved={(data) => setSlip(data)}
        />
      )}

      {slip && (
        <PreBillSheet
          data={slip}
          title={t('offline.slipTitle')}
          note={
            <Notice tone="warning" title={t('offline.savedTitle')}>
              {t('offline.savedHint')}
            </Notice>
          }
          onDone={() => {
            setSlip(null);
            setTarget(null);
          }}
        />
      )}
    </div>
  );
}

function TargetPicker({ pending, onPick, menuSavedAt }: { pending: OutboxEntry[]; onPick: (t: OrderTarget) => void; menuSavedAt: string | null }) {
  const t = useTranslations();
  const waitingAt = (tableNo: number) => pending.filter((e) => e.target.type === 'dine_in' && e.target.tableNo === tableNo).length;
  const tables = Array.from({ length: posConfig.restaurant.tableCount }, (_, i) => i + 1);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
      <h2 className="mb-3 text-xl font-bold">{t('offline.pickTitle')}</h2>
      <div className="mb-4 flex flex-wrap gap-3">
        {isFeatureEnabled('takeaway') && (
          <Button icon="bag" onClick={() => onPick({ type: 'takeaway' })}>
            {t('tables.newTakeaway')}
          </Button>
        )}
        {isFeatureEnabled('delivery') && (
          <Button icon="bike" onClick={() => onPick({ type: 'delivery' })}>
            {t('tables.newDelivery')}
          </Button>
        )}
      </div>
      {isFeatureEnabled('dineIn') && (
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(120px,1fr))]">
          {tables.map((n) => {
            const waiting = waitingAt(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => onPick({ type: 'dine_in', tableNo: n })}
                className={cn(
                  'flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl p-3 shadow-(--shadow-soft) outline-none transition-transform active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-info/40',
                  waiting ? 'bg-warn-tint ring-2 ring-warn' : 'bg-card ring-1 ring-line',
                )}
              >
                <span className="text-sm font-bold text-ink-soft">{t('offline.tableWord')}</span>
                <span className="num text-4xl font-extrabold">{n}</span>
                {waiting > 0 && <span className="text-sm font-bold">{t('offline.waitingCount', { count: waiting })}</span>}
              </button>
            );
          })}
        </div>
      )}
      {menuSavedAt && <p className="mt-4 text-sm text-ink-soft">{t('offline.menuFrom', { when: new Date(menuSavedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) })}</p>}
    </div>
  );
}

function OfflineOrder({ menu, target, onBack, onSaved }: { menu: CachedMenu; target: OrderTarget; onBack: () => void; onSaved: (slip: SlipData) => void }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const cart = useCart();
  const [activeId, setActiveId] = useState(menu.categories[0]?.id);
  const [query, setQuery] = useState('');
  const [optionsFor, setOptionsFor] = useState<MenuItem | null>(null);
  const [customer, setCustomer] = useState<CustomerDraft | null>(null);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  useBackCloses(panelOpen, () => setPanelOpen(false));

  const colorOf = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.color])), [menu.categories]);
  const colorFor = (id: string | undefined) => (id && colorOf.get(id)) ?? '#57534E';
  const perCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of cart.lines) m.set(l.item.categoryId, (m.get(l.item.categoryId) ?? 0) + l.quantity);
    return m;
  }, [cart.lines]);
  const q = query.trim().toLowerCase();
  const available = menu.items.filter((i) => i.isAvailable);
  const visible = q
    ? available.filter((i) => Object.values(i.name).some((n) => typeof n === 'string' && n.toLowerCase().includes(q)))
    : available.filter((i) => i.categoryId === activeId);
  const title = target.type === 'dine_in' ? t('order.table', { table: target.tableNo }) : t(target.type === 'takeaway' ? 'tables.takeaway' : 'tables.delivery');
  const needsCustomer = target.type === 'delivery' && !customer;

  const tap = (item: MenuItem) => (item.optionGroups.length > 0 ? setOptionsFor(item) : cart.add(item));

  const save = () => {
    if (cart.lines.length === 0) return;
    if (needsCustomer) return setEditingCustomer(true);
    const staff = getSessionStaff();
    const entry = outbox.add({
      target,
      customer,
      lines: cartOutboxLines(cart.lines),
      total: cart.total,
      staff: staff ? { id: staff.id, name: staff.name } : null,
    });
    onSaved(orderSlip({ order: null, cart: cart.lines, target, waiter: staff?.name ?? '-', user: deviceName(), offlineNo: entry.slipNo, customer }));
    cart.clear();
    setPanelOpen(false);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row lg:gap-4 lg:p-4">
      <CategoryRail
        categories={menu.categories}
        activeId={q ? undefined : activeId}
        counts={perCategory}
        onSelect={(id) => {
          setQuery('');
          setActiveId(id);
        }}
      />
      <section aria-label={t('order.categories')} className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="flex shrink-0 gap-2">
          <Button size="sm" icon="back" onClick={onBack} className="[&_svg]:rtl:rotate-180">
            {t('offline.otherTable')}
          </Button>
          <label className="relative block flex-1">
            <span className="sr-only">{t('order.search')}</span>
            <Icon name="search" size={20} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('order.search')}
              className="h-12 w-full rounded-xl border-[1.5px] border-line bg-card ps-11 pe-3 text-lg text-ink shadow-(--shadow-soft) outline-none placeholder:text-ink-soft/80 focus-visible:border-go focus-visible:ring-4 focus-visible:ring-go/15"
            />
          </label>
        </div>
        <div className="@container min-h-0 flex-1 overflow-y-auto pb-24 lg:pb-1">
          {visible.length === 0 ? (
            <EmptyState emoji="🔍" title={t('order.noResults', { query: query.trim() })} hint={t('order.noResultsHint')} />
          ) : (
            <div className="grid grid-cols-2 gap-3 @min-[600px]:grid-cols-3 @min-[600px]:gap-4 @min-[880px]:grid-cols-4 @min-[1150px]:grid-cols-5 @min-[1450px]:grid-cols-6">
              {visible.map((item) => (
                <ItemCard key={item.id} item={item} color={colorFor(item.categoryId)} count={cart.perItem.get(item.id) ?? 0} onTap={() => tap(item)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Phones: a bar with the count and total; tap to see the order. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-(--shadow-sheet) backdrop-blur lg:hidden">
        <button type="button" onClick={() => setPanelOpen(true)} className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-ink px-4 text-white">
          <span className="num grid size-9 place-items-center rounded-full bg-white text-lg font-extrabold text-ink">{cart.count}</span>
          <span className="flex-1 text-start text-lg font-bold">{t('order.viewOrder')}</span>
          <span className="num text-xl font-extrabold">{formatMoney(cart.total)}</span>
          <Icon name="chevron" size={22} className="rtl:rotate-180" />
        </button>
      </div>

      <aside
        aria-label={title}
        className={cn(
          'min-h-0 shrink-0 flex-col overflow-hidden bg-card lg:static lg:z-auto lg:flex lg:w-[360px] lg:rounded-2xl lg:shadow-(--shadow-soft) lg:ring-1 lg:ring-line xl:w-[400px]',
          panelOpen ? 'fixed inset-0 z-40 flex' : 'hidden',
        )}
      >
        <header className="flex items-center gap-2 border-b border-line px-3 py-3 lg:px-5">
          <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label={t('order.backToMenu')} onClick={() => setPanelOpen(false)}>
            <Icon name="back" className="rtl:rotate-180" />
          </Button>
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <span className="truncate">{title}</span>
              <span className="rounded-md bg-warn-tint px-1.5 text-sm font-bold">{t('offline.offlineTag')}</span>
            </h2>
            <p className="text-sm text-ink-soft">{t('order.items', { count: cart.count })}</p>
          </div>
        </header>

        {target.type !== 'dine_in' && (
          <button type="button" onClick={() => setEditingCustomer(true)} className="mx-3 mt-3 flex items-center gap-3 rounded-xl bg-paper px-3 py-2.5 text-start ring-1 ring-line">
            <Icon name="bike" size={22} />
            {customer ? (
              <span className="min-w-0 flex-1">
                <b className="block truncate">
                  {customer.name} · <span className="num">{customer.phone}</span>
                </b>
                {customer.address && <span className="block truncate text-sm text-ink-soft">{customer.address}</span>}
              </span>
            ) : (
              <span className="flex-1 font-bold text-ink-soft">{t('customer.add')}</span>
            )}
          </button>
        )}

        {cart.lines.length === 0 ? (
          <EmptyState emoji="🍽️" title={t('order.emptyTitle')} hint={t('order.emptyHint')} className="flex-1 content-center" />
        ) : (
          <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-1">
            {cart.lines.map((line) => {
              const n = names(line.item.name, locale);
              const opts = choiceText(line, locale);
              return (
                <li key={line.key} className={cn('flex items-center gap-3 px-2.5 py-3', line.key === cart.lastKey && 'bg-ok-tint/70')}>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-base font-bold', leadingFor(n.main))}>{n.main}</p>
                    {opts && <p className={cn('text-sm text-ink-soft', leadingFor(opts))}>{opts}</p>}
                    <p className="num mt-0.5 text-base font-bold">{formatMoney(line.unitPrice * line.quantity)}</p>
                  </div>
                  <div className="flex shrink-0 items-center rounded-full bg-paper p-1 ring-1 ring-line" dir="ltr">
                    <button
                      type="button"
                      aria-label={line.quantity === 1 ? t('order.remove') : t('order.oneLess')}
                      onClick={() => (line.quantity === 1 ? cart.remove(line.key) : cart.step(line.key, -1))}
                      className="grid size-10 place-items-center rounded-full bg-card shadow-(--shadow-soft) ring-1 ring-line active:scale-95"
                    >
                      <Icon name={line.quantity === 1 ? 'trash' : 'minus'} size={18} stroke={3} />
                    </button>
                    <span className="num w-9 text-center text-lg font-extrabold">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={t('order.oneMore')}
                      onClick={() => cart.step(line.key, 1)}
                      className="grid size-10 place-items-center rounded-full bg-go text-white active:scale-95"
                    >
                      <Icon name="plus" size={18} stroke={3} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <footer className="space-y-3 border-t border-line bg-paper/60 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-5">
          <p className="text-sm text-ink-soft">{t('offline.priceNote')}</p>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-ink-soft">{t('common.total')}</span>
            <span className="num text-3xl font-extrabold tracking-tight">{formatMoney(cart.total)}</span>
          </div>
          <Button variant="go" icon="printer" className="w-full" disabled={cart.lines.length === 0} onClick={save}>
            {t('offline.saveAndPrint')}
          </Button>
        </footer>
      </aside>

      {optionsFor && (
        <ItemOptionsDialog
          key={optionsFor.id}
          item={optionsFor}
          color={colorFor(optionsFor.categoryId)}
          onClose={() => setOptionsFor(null)}
          onAdd={(choiceIds, quantity) => {
            cart.add(optionsFor, choiceIds, quantity);
            setOptionsFor(null);
          }}
        />
      )}
      {editingCustomer && (
        <CustomerDialog
          open
          initial={customer}
          needAddress={target.type === 'delivery'}
          onCancel={() => setEditingCustomer(false)}
          onSave={(c) => {
            setCustomer(c);
            setEditingCustomer(false);
          }}
        />
      )}
    </div>
  );
}
