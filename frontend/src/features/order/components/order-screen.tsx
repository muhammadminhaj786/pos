'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { orderTotals, type DiscountInput } from '@pos/shared';
import { formatMoney, isFeatureEnabled, posConfig } from '@pos/shared/config';
import type { MenuItem } from '@pos/shared/schemas';
import { isManagerLoggedIn, ManagerPinDialog, type ManagerApproval } from '@/features/auth';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { useErrorText } from '@/lib/use-error-text';
import { setOrderCustomer } from '../api/customers';
import { addLines, addOpenItem, createOrder, findTableOrder, getOrder, pickedUp, removeDiscount, removeLine, requestBill, sendOrder, setDiscount, voidOrder } from '../api/orders';
import { useCart } from '../hooks/use-cart';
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

  const itemById = useMemo(() => new Map(menu.items.map((i) => [i.id, i])), [menu.items]);
  const colorOf = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.color])), [menu.categories]);
  const colorFor = (categoryId: string | undefined) => (categoryId && colorOf.get(categoryId)) ?? '#57534E';
  const visible = menu.items.filter((i) => i.categoryId === activeId);

  const tableNo = target.type === 'dine_in' ? target.tableNo : null;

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

  /** Saves the cart (a new order, or more food on the open one). Returns the saved order. */
  const saveCart = async (send: boolean): Promise<ServerOrder> => {
    if (cart.lines.length === 0) {
      if (!order) throw new Error('nothing to save');
      return send && order.lines.some((l) => l.status === 'new') ? sendOrder(order.id) : order;
    }
    try {
      return order ? await addLines(order.id, cart.lines, send) : await createOrder(target, cart.lines, send, draftCustomer);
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
    try {
      // Paying also sends new food: once it is on a paid bill, the kitchen must make it.
      const saved = await saveCart(true);
      cart.clear();
      setOrder(saved);
      if (next === 'pay') {
        router.push(`/payment/${saved.id}`);
        return; // keep buttons locked while the next screen loads
      }
      setSent(true);
      setTimeout(() => router.push(backTo(target)), 900); // show "Sent" briefly, then back to the list
      return;
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(null);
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
    <div className="flex min-h-0 flex-1 gap-3 p-3">
      <CategoryRail categories={menu.categories} activeId={activeId} counts={perCategory} onSelect={setActiveId} />

      <section aria-label={t('order.categories')} className="min-h-0 flex-1 overflow-y-auto pe-1">
        <div className="grid auto-rows-[224px] grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3 pb-1">
          {visible.map((item) => (
            <ItemCard key={item.id} item={item} color={colorFor(item.categoryId)} count={cart.perItem.get(item.id) ?? 0} onTap={() => tap(item)} />
          ))}
        </div>
      </section>

      <OrderPanel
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
        subtotal={totals.subtotal}
        discountAmount={totals.discount}
        taxAmount={totals.tax}
        onCancelOrder={() => setPinStep({ kind: 'cancel', needPin: kitchenHasFood && !isManagerLoggedIn() })}
        customer={target.type === 'dine_in' ? undefined : customer}
        onEditCustomer={() => setEditingCustomer(true)}
      />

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
        key={choosingDiscount ? 'open' : 'closed'}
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
        key={addingOpenItem ? 'open' : 'closed'}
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
