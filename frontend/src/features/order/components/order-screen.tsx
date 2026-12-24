'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { orderTotals, type DiscountInput } from '@pos/shared';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import type { MenuItem } from '@pos/shared/schemas';
import { isManagerLoggedIn, ManagerPinDialog, type ManagerApproval } from '@/features/auth';
import { useRouter } from '@/i18n/navigation';
import { PreBillSheet, type SlipData } from '@/components/print/pre-bill';
import { Notice } from '@/components/ui/notice';
import { ApiError } from '@/lib/api-client';
import { newRequestKey } from '@/lib/connection';
import { deviceName } from '@/lib/offline/device';
import { saveMenu } from '@/lib/offline/menu-cache';
import { outbox } from '@/lib/offline/outbox';
import { getSessionStaff } from '@/lib/session';
import { useErrorText } from '@/lib/use-error-text';
import { setOrderCustomer } from '../api/customers';
import { addLines, addOpenItem, createOrder, findTableOrder, getOrder, pickedUp, removeDiscount, removeLine, requestBill, sendOrder, setDiscount, voidOrder } from '../api/orders';
import { useBackCloses } from '../hooks/use-back-closes';
import { useCart } from '../hooks/use-cart';
import { cartOutboxLines, orderSlip } from '../lib/slip';
import type { CustomerDraft, Menu, OrderTarget, ServerLine, ServerOrder } from '../types';
import { CategoryRail } from './category-rail';
import { CustomerDialog } from './customer-dialog';
import { DiscountDialog } from './discount-dialog';
import { OpenItemDialog, type OpenItemDraft } from './open-item-dialog';
import { ItemCard } from './item-card';
import { ItemOptionsDialog } from './item-options-dialog';
import { OrderPanel, type PanelBusy } from './order-panel';
import { RemoveLineDialog, type RemovableLine } from './remove-line-dialog';

type Removing = { kind: 'cart'; key: string; line: RemovableLine; categoryId: string } | { kind: 'saved'; line: ServerLine; view: RemovableLine };
type PinStep =
  | { kind: 'line'; line: ServerLine }
  | { kind: 'cancel'; needPin: boolean }
  | { kind: 'discount'; discount: DiscountInput }
  | { kind: 'openItem'; item: OpenItemDraft };

/** The order already open for this table, or the one in the URL. Paid or cancelled ones are not reopened. */
async function fetchOpenOrder(tableNo: number | null, orderId: string | undefined): Promise<ServerOrder | null> {
  const found = tableNo ? await findTableOrder(tableNo) : orderId ? await getOrder(orderId) : null;
  return found && (found.status === 'open' || found.status === 'sent') ? found : null;
}

/** Where to go after sending: the list this order came from. */
const backTo = (target: OrderTarget) => (target.type === 'dine_in' ? '/tables' : `/tables?type=${target.type}`);

/** design/03-order.png: food groups | food cards | the order. */
export function OrderScreen({
  menu,
  target,
  orderId,
  panelTitle,
}: {
  menu: Menu;
  target: OrderTarget;
  /** Takeaway / delivery: open this existing order. Tables find their open order by table number. */
  orderId?: string;
  panelTitle: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const errorText = useErrorText();
  const cart = useCart();

  const [order, setOrder] = useState<ServerOrder | null>(null);
  const [activeId, setActiveId] = useState(menu.categories[0]?.id);
  const [optionsFor, setOptionsFor] = useState<MenuItem | null>(null);
  const [removing, setRemoving] = useState<Removing | null>(null);
  const [pinStep, setPinStep] = useState<PinStep | null>(null);
  const [busy, setBusy] = useState<PanelBusy>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Takeaway / delivery: typed before the order exists, then kept on the order. */
  const [draftCustomer, setDraftCustomer] = useState<CustomerDraft | null>(null);
  const [editingCustomer, setEditingCustomer] = useState(false);
  /** The Pre Bill slip on screen: printed on request, or after an order was saved offline. */
  const [slip, setSlip] = useState<{ data: SlipData; savedOffline: boolean; payLater?: boolean } | null>(null);

  const itemById = useMemo(() => new Map(menu.items.map((i) => [i.id, i])), [menu.items]);
  const colorOf = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.color])), [menu.categories]);
  const colorFor = (categoryId: string | undefined) => (categoryId && colorOf.get(categoryId)) ?? '#57534E';
  const [query, setQuery] = useState('');
  /** Phones and small tablets: the order opens over the menu. Large screens always show it on the side. */
  const [panelOpen, setPanelOpen] = useState(false);
  const q = query.trim().toLowerCase();
  // Search looks at every language's name, so staff can type "biryani" or "بریانی".
  const visible = q
    ? menu.items.filter((i) => Object.values(i.name).some((n) => typeof n === 'string' && n.toLowerCase().includes(q)))
    : menu.items.filter((i) => i.categoryId === activeId);

  const tableNo = target.type === 'dine_in' ? target.tableNo : null;

  // Offline mode: keep this menu on the tablet, so orders can still be taken without internet.
  useEffect(() => {
    if (isFeatureEnabled('offlineMode')) saveMenu(menu);
  }, [menu]);
  // Phones: the order sheet closes with the phone's back button too.
  useBackCloses(panelOpen, () => setPanelOpen(false));

  // Load the list screen ahead of time, so going back after "Send" is instant.
  const listHref = backTo(target);
  useEffect(() => {
    router.prefetch(listHref);
  }, [router, listHref]);

  const reload = useCallback(async () => setOrder(await fetchOpenOrder(tableNo, orderId)), [tableNo, orderId]);

  useEffect(() => {
    let live = true;
    fetchOpenOrder(tableNo, orderId)
      .then((found) => live && setOrder(found))
      .catch((e) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
    // errorText only formats text; load again only when the table or order changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableNo, orderId]);

  const savedActive = order?.lines.filter((l) => l.status !== 'void') ?? [];
  const count = cart.count + savedActive.reduce((n, l) => n + l.quantity, 0);
  // Same maths as the server: the discount covers food not saved yet too.
  const totals = orderTotals(
    [...savedActive, ...cart.lines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity }))],
    order?.discount ?? null,
    posConfig.tax.percent,
  );
  const total = totals.total;
  const kitchenHasFood = savedActive.some((l) => l.status !== 'new');
  const customer = order?.customer ?? draftCustomer;
  const needsCustomer = target.type === 'delivery' && !customer;

  const saveCustomer = async (c: CustomerDraft) => {
    if (order) {
      try {
        setOrder(await setOrderCustomer(order.id, c));
      } catch (e) {
        setError(errorText(e));
      }
    } else setDraftCustomer(c);
    setEditingCustomer(false);
  };

  const perCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of cart.lines) m.set(l.item.categoryId, (m.get(l.item.categoryId) ?? 0) + l.quantity);
    return m;
  }, [cart.lines]);

  const tap = (item: MenuItem) => {
    setError(null);
    if (item.optionGroups.length > 0) setOptionsFor(item);
    else cart.add(item);
  };

  /**
   * Saves the cart (a new order, or more food on the open one). Returns the saved order.
   * `ref` is the round's offline id: if the connection drops and the round is saved on the tablet,
   * sending it later with the same id can never add the food twice.
   */
  const saveCart = async (send: boolean, ref: string): Promise<ServerOrder> => {
    if (cart.lines.length === 0) {
      if (!order) throw new Error('nothing to save');
      return send && order.lines.some((l) => l.status === 'new') ? sendOrder(order.id) : order;
    }
    try {
      return order ? await addLines(order.id, cart.lines, send, ref) : await createOrder(target, cart.lines, send, draftCustomer, ref);
    } catch (e) {
      // Another tablet opened this table a moment ago: load that order and keep this cart, so one more tap adds to it.
      if (e instanceof ApiError && e.code === 'TABLE_HAS_ORDER') await reload();
      throw e;
    }
  };

  const submit = async (next: 'pay' | 'send') => {
    // Delivery: ask who it is for first, then the staff member taps Send again.
    if (needsCustomer) return setEditingCustomer(true);
    setBusy(next);
    setError(null);
    const ref = `off_${newRequestKey()}`;
    try {
      // Paying also sends new food: once it is on a paid bill, the kitchen must make it.
      const saved = await saveCart(true, ref);
      cart.clear();
      setOrder(saved);
      if (next === 'pay') {
        router.push(`/payment/${saved.id}`);
        return; // keep buttons locked while the next screen loads
      }
      // Saved: free the buttons at once (Pay works straight away), show "Sent" briefly, then back to the list.
      setSent(true);
      setBusy(null);
      setTimeout(() => router.push(backTo(target)), 900);
      return;
    } catch (e) {
      // No connection: keep the food on this tablet, print the slip, send it when the internet is back.
      if (isFeatureEnabled('offlineMode') && e instanceof ApiError && e.code === 'NETWORK' && cart.lines.length > 0) {
        saveOffline(ref, next === 'pay');
        setBusy(null);
        return;
      }
      setError(errorText(e));
    }
    setBusy(null);
  };

  /** Offline mode: queue the cart (with the open order, if any) and show the Pre Bill slip. */
  const saveOffline = (ref: string, payLater: boolean) => {
    const staff = getSessionStaff();
    const entry = outbox.add({
      ref,
      target,
      orderId: order?.id,
      orderNumber: order?.number,
      customer: order ? undefined : draftCustomer,
      lines: cartOutboxLines(cart.lines),
      total: cart.total,
      staff: staff ? { id: staff.id, name: staff.name } : null,
    });
    setSlip({
      data: orderSlip({ order, cart: cart.lines, target, waiter: staff?.name ?? '-', user: deviceName(), offlineNo: entry.slipNo, customer: order?.customer ?? draftCustomer }),
      savedOffline: true,
      payLater,
    });
    cart.clear();
    setPanelOpen(false);
  };

  const showPreBill = () => {
    const staff = getSessionStaff();
    setSlip({ data: orderSlip({ order, cart: cart.lines, target, waiter: staff?.name ?? '-', user: deviceName() }), savedOffline: false });
  };

  const askBill = async () => {
    if (!order) return;
    setBusy('bill');
    setError(null);
    try {
      setOrder(await requestBill(order.id));
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(null);
  };

  const markPickedUp = async () => {
    if (!order) return;
    setBusy('bill');
    setError(null);
    try {
      setOrder(await pickedUp(order.id));
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(null);
  };

  const [choosingDiscount, setChoosingDiscount] = useState(false);
  const [addingOpenItem, setAddingOpenItem] = useState(false);
  const takeOffDiscount = async () => {
    if (!order) return;
    setBusy('bill');
    setError(null);
    try {
      setOrder(await removeDiscount(order.id));
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(null);
  };

  const removeSaved = async (line: ServerLine, approval?: ManagerApproval) => {
    if (!order) return;
    const updated = await removeLine(order.id, line.id, approval);
    setOrder(updated.status === 'open' || updated.status === 'sent' ? updated : null);
  };

  /** Unsent food goes at once. Food the kitchen has needs a manager, unless a manager is logged in. */
  const confirmRemove = async () => {
    const r = removing;
    setRemoving(null);
    if (!r) return;
    if (r.kind === 'cart') return cart.remove(r.key);
    if (r.line.status !== 'new' && !isManagerLoggedIn()) return setPinStep({ kind: 'line', line: r.line });
    try {
      await removeSaved(r.line);
    } catch (e) {
      setError(errorText(e));
    }
  };

  const savedView = (line: ServerLine): RemovableLine => ({
    item: (line.menuItemId ? itemById.get(line.menuItemId) : undefined) ?? { imageUrl: null, emoji: null, name: line.name },
    choices: line.choices,
    dealItems: line.dealItems,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
  });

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
        <label className="relative block shrink-0">
          <span className="sr-only">{t('order.search')}</span>
          <Icon name="search" size={20} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('order.search')}
            className="h-12 w-full rounded-xl border-[1.5px] border-line bg-card ps-11 pe-12 text-lg text-ink shadow-(--shadow-soft) outline-none placeholder:text-ink-soft/80 focus-visible:border-go focus-visible:ring-4 focus-visible:ring-go/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('order.clearSearch')}
              className="absolute end-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-soft hover:bg-line/60"
            >
              <Icon name="x" size={20} />
            </button>
          )}
        </label>
        {q && visible.length > 0 && <p className="-mt-1 text-sm font-bold text-ink-soft">{t('order.results', { count: visible.length })}</p>}

        <div className="@container min-h-0 flex-1 overflow-y-auto pb-24 lg:pb-1">
          {visible.length === 0 ? (
            <EmptyState emoji="🔍" title={t('order.noResults', { query: query.trim() })} hint={t('order.noResultsHint')} />
          ) : (
            // Columns follow the space the menu really has (the order panel takes part of the screen):
            // cards stay about 200–260 px wide, big enough to read from arm's length.
            <div className="grid grid-cols-2 gap-3 @min-[600px]:grid-cols-3 @min-[600px]:gap-4 @min-[880px]:grid-cols-4 @min-[1150px]:grid-cols-5 @min-[1450px]:grid-cols-6">
              {visible.map((item) => (
                <ItemCard key={item.id} item={item} color={colorFor(item.categoryId)} count={cart.perItem.get(item.id) ?? 0} onTap={() => tap(item)} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Phones and small tablets: a bar at the bottom with the count and total; tap to see the order. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-(--shadow-sheet) backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-ink px-4 text-white outline-none focus-visible:ring-4 focus-visible:ring-info/40"
        >
          <span key={count} className="num grid size-9 place-items-center rounded-full bg-white text-lg font-extrabold text-ink animate-in duration-200 zoom-in-75">
            {count}
          </span>
          <span className="flex-1 text-start text-lg font-bold">{t('order.viewOrder')}</span>
          <span className="num text-xl font-extrabold">{formatMoney(total)}</span>
          <Icon name="chevron" size={22} className="rtl:rotate-180" />
        </button>
      </div>

      <OrderPanel
        className={cn('lg:static lg:z-auto lg:flex lg:w-[360px] xl:w-[400px]', panelOpen ? 'fixed inset-0 z-40 flex rounded-none lg:rounded-2xl' : 'hidden')}
        onClose={() => setPanelOpen(false)}
        title={panelTitle}
        order={order}
        lines={cart.lines}
        lastKey={cart.lastKey}
        count={count}
        total={total}
        busy={busy}
        sent={sent}
        error={error}
        onStep={cart.step}
        onAskRemove={(line) => setRemoving({ kind: 'cart', key: line.key, line, categoryId: line.item.categoryId })}
        onAskRemoveSaved={(line) => setRemoving({ kind: 'saved', line, view: savedView(line) })}
        onPay={() => submit('pay')}
        onSend={() => submit('send')}
        onRequestBill={askBill}
        onPickedUp={markPickedUp}
        onDiscount={isFeatureEnabled('discounts') ? () => setChoosingDiscount(true) : undefined}
        onOpenItem={isFeatureEnabled('openItem') ? () => setAddingOpenItem(true) : undefined}
        onRemoveDiscount={takeOffDiscount}
        onPreBill={isFeatureEnabled('receiptPrinting') ? showPreBill : undefined}
        subtotal={totals.subtotal}
        discountAmount={totals.discount}
        taxAmount={totals.tax}
        onCancelOrder={() => setPinStep({ kind: 'cancel', needPin: kitchenHasFood && !isManagerLoggedIn() })}
        customer={target.type === 'dine_in' ? undefined : customer}
        onEditCustomer={() => setEditingCustomer(true)}
      />

      {slip && (
        <PreBillSheet
          data={slip.data}
          title={t('offline.slipTitle')}
          note={
            slip.savedOffline ? (
              <Notice tone="warning" title={t('offline.savedTitle')}>
                {slip.payLater ? t('offline.savedPayLater') : t('offline.savedHint')}
              </Notice>
            ) : undefined
          }
          onDone={() => {
            const offline = slip.savedOffline;
            setSlip(null);
            if (offline) router.push(backTo(target));
          }}
        />
      )}

      {editingCustomer && (
        <CustomerDialog
          open
          initial={customer}
          needAddress={target.type === 'delivery'}
          onCancel={() => setEditingCustomer(false)}
          onSave={saveCustomer}
        />
      )}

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

      <RemoveLineDialog
        line={removing ? (removing.kind === 'cart' ? removing.line : removing.view) : null}
        color={colorFor(removing?.kind === 'cart' ? removing.categoryId : removing?.line.menuItemId ? itemById.get(removing.line.menuItemId)?.categoryId : undefined)}
        needsManager={removing?.kind === 'saved' && removing.line.status !== 'new' && !isManagerLoggedIn()}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />

      <ManagerPinDialog
        open={pinStep?.kind === 'line'}
        title={t('order.removeSentTitle')}
        description={t('order.managerNeeded')}
        confirmLabel={t('order.yesRemove')}
        onCancel={() => setPinStep(null)}
        onApprove={async (approval) => {
          if (pinStep?.kind !== 'line') return;
          await removeSaved(pinStep.line, approval);
          setPinStep(null);
        }}
      />

      <DiscountDialog
        key={choosingDiscount ? 'discount-open' : 'discount-closed'}
        open={choosingDiscount}
        subtotal={totals.subtotal}
        onCancel={() => setChoosingDiscount(false)}
        onNext={(discount) => {
          setChoosingDiscount(false);
          setPinStep({ kind: 'discount', discount });
        }}
      />

      <ManagerPinDialog
        open={pinStep?.kind === 'discount'}
        title={
          pinStep?.kind === 'discount'
            ? pinStep.discount.kind === 'percent'
              ? t('discount.confirmPercent', { value: pinStep.discount.value })
              : t('discount.confirmAmount', { amount: formatMoney(pinStep.discount.value) })
            : ''
        }
        reasons={[t('discount.reasonRegular'), t('discount.reasonStaff'), t('discount.reasonComplaint'), t('discount.reasonGuest'), t('discount.reasonOther')]}
        needPin={!isManagerLoggedIn()}
        danger={false}
        confirmLabel={t('discount.apply')}
        onCancel={() => setPinStep(null)}
        onApprove={async (approval, reason) => {
          if (!order || pinStep?.kind !== 'discount') return;
          setOrder(await setDiscount(order.id, { ...pinStep.discount, reason: reason ?? t('discount.reasonOther'), ...approval }));
          setPinStep(null);
        }}
      />

      <OpenItemDialog
        key={addingOpenItem ? 'open-item-open' : 'open-item-closed'}
        open={addingOpenItem}
        onCancel={() => setAddingOpenItem(false)}
        onNext={(item) => {
          setAddingOpenItem(false);
          setPinStep({ kind: 'openItem', item });
        }}
      />

      <ManagerPinDialog
        open={pinStep?.kind === 'openItem'}
        title={
          pinStep?.kind === 'openItem'
            ? t('openItem.confirm', { name: pinStep.item.name, amount: formatMoney(pinStep.item.price * pinStep.item.quantity) })
            : ''
        }
        needPin={!isManagerLoggedIn()}
        danger={false}
        confirmLabel={t('openItem.add')}
        onCancel={() => setPinStep(null)}
        onApprove={async (approval) => {
          if (!order || pinStep?.kind !== 'openItem') return;
          setOrder(await addOpenItem(order.id, { ...pinStep.item, ...approval }));
          setPinStep(null);
        }}
      />

      <ManagerPinDialog
        open={pinStep?.kind === 'cancel'}
        title={t('order.cancelTitle')}
        reasons={[t('order.reasonLeft'), t('order.reasonWrong'), t('order.reasonComplaint'), t('order.reasonOther')]}
        needPin={pinStep?.kind === 'cancel' && pinStep.needPin}
        confirmLabel={t('order.yesCancel')}
        onCancel={() => setPinStep(null)}
        onApprove={async (approval, reason) => {
          if (!order) return;
          await voidOrder(order.id, reason ?? t('order.reasonOther'), approval);
          setPinStep(null);
          cart.clear();
          router.push(backTo(target));
        }}
      />
    </div>
  );
}
