'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { MenuItem } from '@pos/shared/schemas';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { createOrder } from '../api/orders';
import { useCart } from '../hooks/use-cart';
import type { CartLine, Menu, OrderTarget } from '../types';
import { CategoryRail } from './category-rail';
import { ItemCard } from './item-card';
import { ItemOptionsDialog } from './item-options-dialog';
import { OrderPanel, type PanelBusy } from './order-panel';
import { RemoveLineDialog } from './remove-line-dialog';

/** design/03-order.png: food groups | food cards | the order. */
export function OrderScreen({ menu, target, panelTitle }: { menu: Menu; target: OrderTarget; panelTitle: string }) {
  const t = useTranslations();
  const router = useRouter();
  const cart = useCart();

  const [activeId, setActiveId] = useState(menu.categories[0]?.id);
  const [optionsFor, setOptionsFor] = useState<MenuItem | null>(null);
  const [removing, setRemoving] = useState<CartLine | null>(null);
  const [busy, setBusy] = useState<PanelBusy>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const colorOf = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.color])), [menu.categories]);
  const color = (item: MenuItem) => colorOf.get(item.categoryId) ?? '#57534E';
  const visible = menu.items.filter((i) => i.categoryId === activeId);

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

  const submit = async (next: 'pay' | 'send') => {
    setBusy(next);
    setError(null);
    try {
      const order = await createOrder(target, cart.lines);
      if (next === 'pay') {
        router.push(`/payment/${order.id}`);
        return; // keep buttons locked while the next screen loads
      }
      setSent(true);
      cart.clear();
      setTimeout(() => router.push('/tables'), 900); // show "Sent" briefly, then back to tables
    } catch (e) {
      // 400 = a rule from the server (e.g. item just sold out): show its message. Anything else = connection.
      setError(e instanceof ApiError && e.status === 400 ? e.message : t('common.serverDown'));
    }
    setBusy(null);
  };

  return (
    <div className="flex min-h-0 flex-1 gap-3 p-3">
      <CategoryRail categories={menu.categories} activeId={activeId} counts={perCategory} onSelect={setActiveId} />

      <section aria-label={t('order.categories')} className="min-h-0 flex-1 overflow-y-auto pe-1">
        <div className="grid auto-rows-[224px] grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3 pb-1">
          {visible.map((item) => (
            <ItemCard key={item.id} item={item} color={color(item)} count={cart.perItem.get(item.id) ?? 0} onTap={() => tap(item)} />
          ))}
        </div>
      </section>

      <OrderPanel
        title={panelTitle}
        lines={cart.lines}
        lastKey={cart.lastKey}
        count={cart.count}
        total={cart.total}
        busy={busy}
        sent={sent}
        error={error}
        onStep={cart.step}
        onAskRemove={setRemoving}
        onPay={() => submit('pay')}
        onSend={() => submit('send')}
      />

      {optionsFor && (
        <ItemOptionsDialog
          key={optionsFor.id}
          item={optionsFor}
          color={color(optionsFor)}
          onClose={() => setOptionsFor(null)}
          onAdd={(choiceIds, quantity) => {
            cart.add(optionsFor, choiceIds, quantity);
            setOptionsFor(null);
          }}
        />
      )}

      <RemoveLineDialog
        line={removing}
        color={removing ? color(removing.item) : ''}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) cart.remove(removing.key);
          setRemoving(null);
        }}
      />
    </div>
  );
}
