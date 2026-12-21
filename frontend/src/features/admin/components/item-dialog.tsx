'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { isFeatureEnabled } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ItemDraft } from '../api/admin';
import { slugId } from '../lib/slug';
import { field, localName } from '../lib/text';
import type { Category, MenuItem, OptionGroup } from '../types';

type DealDraft = { menuItemId: string; quantity: string };
type ChoiceDraft = { id?: string; en: string; ur: string; delta: string };
type GroupDraft = { id?: string; en: string; ur: string; kind: 'one' | 'many'; choices: ChoiceDraft[] };

const toDraft = (groups: OptionGroup[]): GroupDraft[] =>
  groups.map((g) => ({
    id: g.id,
    en: g.name.en,
    ur: g.name.ur ?? '',
    kind: g.kind,
    choices: g.choices.map((c) => ({ id: c.id, en: c.name.en, ur: c.name.ur ?? '', delta: String(c.priceDelta) })),
  }));

const isWhole = (s: string, allowNegative: boolean) => (allowNegative ? /^-?\d+$/ : /^\d+$/).test(s.trim());

/** Keeps existing ids (old orders point at them) and makes new ones from the English name. */
function toGroups(drafts: GroupDraft[]): OptionGroup[] {
  const groupIds: string[] = [];
  return drafts.map((g) => {
    const id = g.id ?? slugId(g.en, groupIds);
    groupIds.push(id);
    const choiceIds: string[] = [];
    return {
      id,
      kind: g.kind,
      name: { en: g.en.trim(), ...(g.ur.trim() && { ur: g.ur.trim() }) },
      choices: g.choices.map((c) => {
        const cid = c.id ?? slugId(c.en, choiceIds);
        choiceIds.push(cid);
        return { id: cid, name: { en: c.en.trim(), ...(c.ur.trim() && { ur: c.ur.trim() }) }, priceDelta: Number(c.delta.trim()) };
      }),
    };
  });
}

/**
 * Add or change a menu item. Price is whole rupees with the default choices.
 * Option groups: "one" = pick exactly one (first is the default), "many" = any number of extras.
 */
export function ItemDialog({
  item,
  categories,
  allItems,
  defaultCategoryId,
  locale,
  error,
  onCancel,
  onSave,
}: {
  item: MenuItem | null;
  categories: Category[];
  /** For picking the dishes inside a deal. */
  allItems: MenuItem[];
  defaultCategoryId: string;
  locale: string;
  error?: string | null;
  onCancel: () => void;
  onSave: (draft: ItemDraft) => Promise<void>;
}) {
  const t = useTranslations('admin');
  const common = useTranslations('common');
  const [en, setEn] = useState(item?.name.en ?? '');
  const [ur, setUr] = useState(item?.name.ur ?? '');
  const [price, setPrice] = useState(item ? String(item.price) : '');
  const [emoji, setEmoji] = useState(item?.emoji ?? '');
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? defaultCategoryId);
  const [isAvailable, setAvailable] = useState(item?.isAvailable ?? true);
  const [groups, setGroups] = useState<GroupDraft[]>(toDraft(item?.optionGroups ?? []));
  const [deal, setDeal] = useState<DealDraft[]>((item?.dealItems ?? []).map((d) => ({ menuItemId: d.menuItemId, quantity: String(d.quantity) })));
  // A deal is made of normal dishes; a dish already inside a deal cannot become one.
  const dealChoices = allItems.filter((i) => i.id !== item?.id && i.dealItems.length === 0);
  const usedInDeal = item ? allItems.some((i) => i.dealItems.some((d) => d.menuItemId === item.id)) : false;
  const dealOk = deal.every((d) => d.menuItemId && /^\d+$/.test(d.quantity.trim()) && Number(d.quantity) >= 1 && Number(d.quantity) <= 20) && new Set(deal.map((d) => d.menuItemId)).size === deal.length;
  const setDealRow = (i: number, patch: Partial<DealDraft>) => setDeal((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const [busy, setBusy] = useState(false);

  const groupsOk = groups.every((g) => g.en.trim() && g.choices.length > 0 && g.choices.every((c) => c.en.trim() && isWhole(c.delta, true)));
  const ready = en.trim() && isWhole(price, false) && categoryId && groupsOk && dealOk;

  const setGroup = (gi: number, patch: Partial<GroupDraft>) => setGroups((gs) => gs.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const setChoice = (gi: number, ci: number, patch: Partial<ChoiceDraft>) =>
    setGroup(gi, { choices: groups[gi]!.choices.map((c, i) => (i === ci ? { ...c, ...patch } : c)) });

  const save = async () => {
    setBusy(true);
    try {
      await onSave({
        categoryId,
        name: { en: en.trim(), ...(ur.trim() && { ur: ur.trim() }) },
        price: Number(price.trim()),
        emoji: emoji.trim() || null,
        isAvailable,
        optionGroups: toGroups(groups),
        dealItems: deal.map((d) => ({ menuItemId: d.menuItemId, quantity: Number(d.quantity.trim()) })),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-6 sm:max-w-2xl">
        <DialogTitle className="text-2xl font-extrabold">{item ? t('editItem') : t('addItem')}</DialogTitle>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 font-bold">
            {t('nameEn')}
            <Input className={field} dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} />
          </label>
          <label className="grid gap-1 font-bold">
            {t('nameUr')}
            <Input className={field} dir="rtl" value={ur} onChange={(e) => setUr(e.target.value)} />
          </label>
          <label className="grid gap-1 font-bold">
            {t('price')}
            <Input className={`${field} num`} dir="ltr" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="grid gap-1 font-bold">
            {t('emoji')}
            <Input className={field} value={emoji} onChange={(e) => setEmoji(e.target.value)} />
          </label>
          <label className="grid gap-1 font-bold">
            {t('category')}
            <select className={field} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {localName(c.name, locale)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 self-end font-bold">
            <input type="checkbox" className="size-6" checked={isAvailable} onChange={(e) => setAvailable(e.target.checked)} />
            {t('available')}
          </label>
        </div>

        <section className="grid gap-3">
          <h3 className="text-xl font-extrabold">{t('options')}</h3>
          <p className="text-ink-soft">{t('optionsHelp')}</p>
          {groups.map((g, gi) => (
            <fieldset key={gi} className="grid gap-2 rounded-2xl border-[1.5px] border-edge/60 p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
                <Input className={field} dir="ltr" placeholder={t('groupNameEn')} aria-label={t('groupNameEn')} value={g.en} onChange={(e) => setGroup(gi, { en: e.target.value })} />
                <Input className={field} dir="rtl" placeholder={t('nameUr')} aria-label={t('nameUr')} value={g.ur} onChange={(e) => setGroup(gi, { ur: e.target.value })} />
                <select className={field} aria-label={t('groupKind')} value={g.kind} onChange={(e) => setGroup(gi, { kind: e.target.value as 'one' | 'many' })}>
                  <option value="one">{t('kindOne')}</option>
                  <option value="many">{t('kindMany')}</option>
                </select>
                <Button size="xs" variant="dangerOutline" icon="trash" onClick={() => setGroups((gs) => gs.filter((_, i) => i !== gi))}>
                  {t('remove')}
                </Button>
              </div>
              {g.choices.map((c, ci) => (
                <div key={ci} className="grid gap-2 ps-4 sm:grid-cols-[1fr_1fr_8rem_auto]">
                  <Input className={field} dir="ltr" placeholder={t('choiceNameEn')} aria-label={t('choiceNameEn')} value={c.en} onChange={(e) => setChoice(gi, ci, { en: e.target.value })} />
                  <Input className={field} dir="rtl" placeholder={t('nameUr')} aria-label={t('nameUr')} value={c.ur} onChange={(e) => setChoice(gi, ci, { ur: e.target.value })} />
                  <Input className={`${field} num`} dir="ltr" placeholder={t('priceChange')} aria-label={t('priceChange')} value={c.delta} onChange={(e) => setChoice(gi, ci, { delta: e.target.value })} />
                  <Button size="xs" icon="x" onClick={() => setGroup(gi, { choices: g.choices.filter((_, i) => i !== ci) })}>
                    {t('remove')}
                  </Button>
                </div>
              ))}
              <Button size="xs" icon="plus" className="justify-self-start" onClick={() => setGroup(gi, { choices: [...g.choices, { en: '', ur: '', delta: '0' }] })}>
                {t('addChoice')}
              </Button>
            </fieldset>
          ))}
          <Button size="sm" icon="plus" className="justify-self-start" onClick={() => setGroups((gs) => [...gs, { en: '', ur: '', kind: 'one', choices: [{ en: '', ur: '', delta: '0' }] }])}>
            {t('addGroup')}
          </Button>
        </section>

        {isFeatureEnabled('deals') && !usedInDeal && (
          <section className="grid gap-3">
            <h3 className="text-xl font-extrabold">{t('deal')}</h3>
            <p className="text-ink-soft">{t('dealHelp')}</p>
            {deal.map((d, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_6rem_auto]">
                <select className={field} aria-label={t('dealDish')} value={d.menuItemId} onChange={(e) => setDealRow(i, { menuItemId: e.target.value })}>
                  <option value="">{t('dealPick')}</option>
                  {dealChoices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji ?? ''} {localName(c.name, locale)}
                    </option>
                  ))}
                </select>
                <Input className={`${field} num`} dir="ltr" inputMode="numeric" aria-label={t('dealQuantity')} value={d.quantity} onChange={(e) => setDealRow(i, { quantity: e.target.value })} />
                <Button size="xs" icon="x" onClick={() => setDeal((ds) => ds.filter((_, j) => j !== i))}>
                  {t('remove')}
                </Button>
              </div>
            ))}
            <Button size="sm" icon="plus" className="justify-self-start" onClick={() => setDeal((ds) => [...ds, { menuItemId: '', quantity: '1' }])}>
              {t('dealAdd')}
            </Button>
          </section>
        )}

        {error && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button variant="go" className="flex-1" icon="check" disabled={busy || !ready} onClick={save}>
            {t('save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
