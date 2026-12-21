'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import { localName } from '../lib/text';
import type { Category, MenuItem } from '../types';
import { CategoryDialog, type CategoryDraft } from './category-dialog';
import { ConfirmDialog } from './confirm-dialog';
import { ItemDialog } from './item-dialog';
import { MenuImportDialog } from './menu-import-dialog';
import { StockDialog } from './stock-dialog';

type Editing =
  | { kind: 'category'; category: Category | null }
  | { kind: 'item'; item: MenuItem | null }
  | { kind: 'deleteCategory'; category: Category }
  | { kind: 'deleteItem'; item: MenuItem }
  | { kind: 'stock'; item: MenuItem }
  | { kind: 'import' }
  | null;

/** Manager: categories on the side, the chosen category's items beside them. Prices, names, options, finished/back on. */
export function MenuAdmin() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const errorText = useErrorText();
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([adminApi.listCategories(), adminApi.listItems()])
      .then(([c, i]) => {
        if (!live) return;
        setCategories(c);
        setItems(i);
      })
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [version]);

  const reload = () => setVersion((v) => v + 1);
  const open = (next: Editing) => {
    setError(null);
    setEditing(next);
  };
  /** Runs a change; on success closes the dialog and reloads, on failure shows why and keeps the dialog. */
  const run = async (work: () => Promise<unknown>) => {
    setError(null);
    try {
      await work();
      setEditing(null);
      reload();
    } catch (e) {
      setError(e);
    }
  };

  if (!categories) {
    return <p className="p-10 text-center text-xl">{error ? errorText(error) : t('loading')}</p>;
  }

  const chosen = categories.find((c) => c.id === chosenId) ?? categories[0] ?? null;
  const shown = chosen ? items.filter((i) => i.categoryId === chosen.id) : [];

  const saveCategory = (draft: CategoryDraft) =>
    run(() =>
      editing?.kind === 'category' && editing.category
        ? adminApi.updateCategory(editing.category.id, draft)
        : adminApi.createCategory({ ...draft, sortOrder: categories.length }),
    );
  const saveItem = (draft: adminApi.ItemDraft) =>
    run(() => (editing?.kind === 'item' && editing.item ? adminApi.updateItem(editing.item.id, draft) : adminApi.createItem(draft)));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:gap-4 sm:p-5 lg:flex-row lg:gap-5">
      <aside className="no-scrollbar -mx-3 flex shrink-0 gap-2 overflow-x-auto px-3 pb-1 lg:mx-0 lg:w-72 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:px-0">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChosenId(c.id)}
            aria-pressed={c.id === chosen?.id}
            className={`flex min-h-14 shrink-0 items-center gap-3 rounded-xl border-[1.5px] px-4 text-start text-lg font-bold whitespace-nowrap lg:whitespace-normal ${
              c.id === chosen?.id ? 'border-ink bg-card shadow-(--shadow-lift)' : 'border-line bg-card shadow-(--shadow-soft)'
            }`}
            style={{ borderInlineStartColor: c.color, borderInlineStartWidth: 8 }}
          >
            <span aria-hidden>{c.icon}</span>
            <span className="flex-1">{localName(c.name, locale)}</span>
            <span className="num text-ink-soft">{items.filter((i) => i.categoryId === c.id).length}</span>
          </button>
        ))}
        <Button size="sm" icon="plus" onClick={() => open({ kind: 'category', category: null })}>
          {t('addCategory')}
        </Button>
        <Button size="sm" variant="go" icon="camera" onClick={() => open({ kind: 'import' })}>
          {t('import.open')}
        </Button>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
        {error !== null && !editing && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{errorText(error)}</p>}
        {chosen ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="me-auto text-2xl font-extrabold">
                {chosen.icon} {localName(chosen.name, locale)}
              </h2>
              <Button size="xs" onClick={() => open({ kind: 'category', category: chosen })}>
                {t('edit')}
              </Button>
              <Button size="xs" variant="dangerOutline" icon="trash" onClick={() => open({ kind: 'deleteCategory', category: chosen })}>
                {t('delete')}
              </Button>
              <Button size="sm" variant="go" icon="plus" onClick={() => open({ kind: 'item', item: null })}>
                {t('addItem')}
              </Button>
            </div>
            {shown.length === 0 && <p className="p-6 text-center text-lg text-ink-soft">{t('noItems')}</p>}
            <ul className="grid gap-2">
              {shown.map((item) => (
                <li key={item.id} className={`flex flex-wrap items-center gap-3 rounded-2xl bg-card p-3 shadow-(--shadow-soft) ring-1 ring-line ${item.isAvailable ? '' : 'opacity-70'}`}>
                  <span className="text-3xl" aria-hidden>
                    {item.emoji ?? '🍽️'}
                  </span>
                  <span className="min-w-40 flex-1">
                    <b className="block text-lg">{localName(item.name, locale)}</b>
                    {item.dealItems.length > 0 && (
                      <span className="block text-ink-soft">{item.dealItems.map((d) => `${d.quantity}× ${localName(d.name, locale)}`).join(' + ')}</span>
                    )}
                    {item.optionGroups.length > 0 && (
                      <span className="text-ink-soft">{item.optionGroups.map((g) => localName(g.name, locale)).join(' · ')}</span>
                    )}
                  </span>
                  <span className="num text-lg font-extrabold">{formatMoney(item.price)}</span>
                  {isFeatureEnabled('inventory') && (
                    <Button size="xs" variant={item.stock === 0 ? 'danger' : 'outline'} onClick={() => open({ kind: 'stock', item })}>
                      {item.stock === null ? t('stockNotCounted') : t('stockLeft', { count: item.stock })}
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant={item.isAvailable ? 'outline' : 'danger'}
                    onClick={() => run(() => adminApi.setAvailable(item.id, !item.isAvailable))}
                  >
                    {item.isAvailable ? t('markFinished') : t('finished')}
                  </Button>
                  <Button size="xs" onClick={() => open({ kind: 'item', item })}>
                    {t('edit')}
                  </Button>
                  <Button size="xs" variant="dangerOutline" icon="trash" onClick={() => open({ kind: 'deleteItem', item })}>
                    {t('delete')}
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="p-6 text-center text-lg text-ink-soft">{t('noCategories')}</p>
        )}
      </section>

      {editing?.kind === 'category' && <CategoryDialog category={editing.category} error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)} onSave={saveCategory} />}
      {editing?.kind === 'item' && (
        <ItemDialog
          item={editing.item}
          categories={categories}
          allItems={items}
          defaultCategoryId={chosen?.id ?? ''}
          locale={locale}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)}
          onSave={saveItem}
        />
      )}
      {editing?.kind === 'deleteCategory' && (
        <ConfirmDialog
          title={t('deleteQuestion', { name: localName(editing.category.name, locale) })}
          body={t('deleteCategoryHelp')}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)}
          onConfirm={() => run(() => adminApi.deleteCategory(editing.category.id))}
        />
      )}
      {editing?.kind === 'import' && (
        <MenuImportDialog
          categories={categories}
          items={items}
          defaultCategoryId={chosen?.id ?? ''}
          locale={locale}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      {editing?.kind === 'stock' && (
        <StockDialog
          name={localName(editing.item.name, locale)}
          stock={editing.item.stock}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)}
          onSave={(stock) => run(() => adminApi.setStock(editing.item.id, stock))}
        />
      )}
      {editing?.kind === 'deleteItem' && (
        <ConfirmDialog
          title={t('deleteQuestion', { name: localName(editing.item.name, locale) })}
          body={t('deleteItemHelp')}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)}
          onConfirm={() => run(() => adminApi.deleteItem(editing.item.id))}
        />
      )}
    </div>
  );
}
