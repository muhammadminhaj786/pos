'use client';

import { useRef, useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { useTranslations } from 'next-intl';
import { findMatch, nameSimilarity, parseMenuLines, type ParsedRow } from '@pos/shared';
import type { MenuImport, MenuImportResult } from '@pos/shared/schemas';
import { formatMoney } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/ui/notice';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import { readMenuPhoto } from '../lib/menu-ocr';
import { field, localName } from '../lib/text';
import type { Category, MenuItem } from '../types';

/** A group for a row: an existing category id, or "new:<key>" for a group made from a menu heading. */
type GroupRef = string;
type NewGroup = { key: string; en: string };

type Row = {
  key: number;
  include: boolean;
  en: string;
  ur: string;
  price: string;
  otherPrices: number[];
  /** The dish already on the menu that this row is (its price gets updated), or null for a new dish. */
  match: MenuItem | null;
  /** What the photo said, to fall back on if the manager says it is not the matched dish. */
  read: { en: string; ur: string };
  group: GroupRef;
};

type Step =
  | { kind: 'pick' }
  | { kind: 'reading'; progress: number }
  | { kind: 'review' }
  | { kind: 'done'; result: MenuImportResult };

const isWhole = (s: string) => /^\d{1,7}$/.test(s.trim());

/** A phone or tablet (touch screen): there "Take photo" opens the camera. A computer with a mouse only gets "Choose photo". */
const TOUCH = '(pointer: coarse)';
const subscribeTouch = (onChange: () => void) => {
  const mq = window.matchMedia(TOUCH);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};
const useHasCamera = () =>
  useSyncExternalStore(
    subscribeTouch,
    () => window.matchMedia(TOUCH).matches,
    () => false,
  );

const NEW = 'new:';

/** Existing category that a printed heading names ("BBQ", "Sweets", "میٹھا"), if any. */
function categoryFor(section: string, categories: Category[]) {
  let best: Category | null = null;
  let bestScore = 0;
  for (const c of categories) {
    const score = Math.max(nameSimilarity(section, c.name.en), c.name.ur ? nameSimilarity(section, c.name.ur) : 0);
    if (score > bestScore) [best, bestScore] = [c, score];
  }
  return bestScore >= 0.75 ? best : null;
}

/**
 * Manager: take a photo of a printed menu, check what was read, then save.
 * Nothing is saved until the manager presses Save: every name, price and group can be fixed first.
 */
export function MenuImportDialog({
  categories,
  items,
  defaultCategoryId,
  locale,
  onClose,
  onSaved,
}: {
  categories: Category[];
  items: MenuItem[];
  defaultCategoryId: string;
  locale: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations('admin.import');
  const admin = useTranslations('admin');
  const common = useTranslations('common');
  const errorText = useErrorText();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const hasCamera = useHasCamera();
  const [step, setStep] = useState<Step>({ kind: 'pick' });
  const [rows, setRows] = useState<Row[]>([]);
  const [newGroups, setNewGroups] = useState<NewGroup[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const nextKey = useRef(0);

  const fallbackGroup = defaultCategoryId || categories[0]?.id || '';

  const toRows = (parsed: ParsedRow[]) => {
    const groups: NewGroup[] = [];
    const out = parsed.map((p): Row => {
      const match = findMatch(p, items);
      let group: GroupRef = match?.categoryId ?? fallbackGroup;
      if (!match && p.section) {
        const existing = categoryFor(p.section, categories);
        if (existing) group = existing.id;
        else {
          let g = groups.find((x) => x.en === p.section);
          if (!g) groups.push((g = { key: `g${groups.length + 1}`, en: p.section }));
          group = NEW + g.key;
        }
      }
      return {
        key: nextKey.current++,
        // Same price as now: nothing to change, so it starts unticked.
        include: !match || match.price !== p.price,
        // A dish already on the menu keeps its own names (only the price changes), so show those, not the reading.
        en: match ? match.name.en : p.en,
        ur: match ? (match.name.ur ?? '') : p.ur,
        price: String(p.price),
        otherPrices: p.otherPrices,
        match,
        read: { en: p.en, ur: p.ur },
        group,
      };
    });
    // A heading with no dish under it (the menu's title) is not offered as a group.
    setNewGroups(groups.filter((g) => out.some((r) => r.group === NEW + g.key)));
    setRows(out);
  };

  const read = async (file: File) => {
    setError(null);
    setReadFailed(false);
    setStep({ kind: 'reading', progress: 0 });
    try {
      const lines = await readMenuPhoto(file, (progress) => setStep({ kind: 'reading', progress }));
      toRows(parseMenuLines(lines));
      setStep({ kind: 'review' });
    } catch (e) {
      console.error(e);
      setReadFailed(true);
      setStep({ kind: 'pick' });
    }
  };

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void read(file);
  };

  const setRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addBlankRow = () =>
    setRows((rs) => [...rs, { key: nextKey.current++, include: true, en: '', ur: '', price: '', otherPrices: [], match: null, read: { en: '', ur: '' }, group: fallbackGroup }]);
  const setAllGroups = (group: GroupRef) => setRows((rs) => rs.map((r) => (r.match ? r : { ...r, group })));

  const chosen = rows.filter((r) => r.include);
  const rowOk = (r: Row) => (r.match || r.en.trim()) && isWhole(r.price) && (r.match || r.group);
  const ready = chosen.length > 0 && chosen.every(rowOk);

  const save = async () => {
    setBusy(true);
    setError(null);
    const add = chosen.filter((r) => !r.match);
    const usedKeys = new Set(add.filter((r) => r.group.startsWith(NEW)).map((r) => r.group.slice(NEW.length)));
    const body: MenuImport = {
      newCategories: newGroups.filter((g) => usedKeys.has(g.key) && g.en.trim()).map((g) => ({ key: g.key, name: { en: g.en.trim() } })),
      add: add.map((r) => ({
        name: { en: r.en.trim(), ...(r.ur.trim() && { ur: r.ur.trim() }) },
        price: Number(r.price.trim()),
        ...(r.group.startsWith(NEW) ? { categoryKey: r.group.slice(NEW.length) } : { categoryId: r.group }),
      })),
      updatePrices: chosen.filter((r) => r.match).map((r) => ({ id: r.match!.id, price: Number(r.price.trim()) })),
    };
    try {
      const result = await adminApi.importMenu(body);
      setStep({ kind: 'done', result });
      onSaved();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  const groupSelect = (value: GroupRef, onChange: (g: GroupRef) => void, label: string, placeholder?: string) => (
    <select className={field} aria-label={label} value={value} onChange={(e) => e.target.value && onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {newGroups.length > 0 && (
        <optgroup label={t('newGroups')}>
          {newGroups.map((g) => (
            <option key={g.key} value={NEW + g.key}>
              ＋ {g.en || t('unnamedGroup')}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label={t('menuGroups')}>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.icon} {localName(c.name, locale)}
          </option>
        ))}
      </optgroup>
    </select>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && step.kind !== 'reading' && onClose()}>
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-5 sm:max-w-3xl sm:p-6">
        <DialogTitle className="text-2xl font-extrabold">{t('title')}</DialogTitle>

        {step.kind === 'pick' && (
          <>
            <DialogDescription className="text-lg text-ink">{t('pickHelp')}</DialogDescription>
            <ul className="grid gap-1 ps-5 text-base text-ink-soft [list-style:disc]">
              <li>{t('tipLight')}</li>
              <li>{t('tipStraight')}</li>
              <li>{t('tipUrdu')}</li>
            </ul>
            {readFailed && <Notice title={t('readFailedTitle')}>{t('readFailed')}</Notice>}
            {/* Both inputs are hidden; the buttons below open them. capture="environment" opens the back camera on a phone. */}
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              data-testid="menu-photo-camera"
              onChange={pickFile}
            />
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              data-testid="menu-photo-file"
              onChange={pickFile}
            />
            {hasCamera && (
              <Button variant="go" icon="camera" onClick={() => cameraInput.current?.click()}>
                {t('takePhoto')}
              </Button>
            )}
            <div className="flex flex-wrap gap-3">
              <Button className="flex-1" onClick={onClose}>
                {common('cancel')}
              </Button>
              <Button variant={hasCamera ? 'outline' : 'go'} className="flex-1" icon="image" onClick={() => fileInput.current?.click()}>
                {t('choosePhoto')}
              </Button>
            </div>
          </>
        )}

        {step.kind === 'reading' && (
          <div className="grid gap-3 py-6" role="status">
            <p className="text-center text-xl font-bold">{t('reading')}</p>
            <div className="h-3 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(step.progress * 100)}%` }} />
            </div>
            <p className="text-center text-ink-soft">{t('readingHelp')}</p>
          </div>
        )}

        {step.kind === 'review' && (
          <>
            <DialogDescription className="text-lg text-ink">
              {rows.length ? t('reviewHelp', { count: rows.length }) : t('nothingRead')}
            </DialogDescription>

            {newGroups.length > 0 && (
              <section className="grid gap-2 rounded-2xl border-[1.5px] border-line p-3">
                <h3 className="text-lg font-extrabold">{t('newGroupsTitle')}</h3>
                <p className="text-ink-soft">{t('newGroupsHelp')}</p>
                {newGroups.map((g) => (
                  <Input
                    key={g.key}
                    className={field}
                    dir="ltr"
                    aria-label={t('groupName')}
                    value={g.en}
                    onChange={(e) => setNewGroups((gs) => gs.map((x) => (x.key === g.key ? { ...x, en: e.target.value } : x)))}
                  />
                ))}
              </section>
            )}

            {rows.some((r) => !r.match) && (
              <label className="grid gap-1 font-bold">
                {t('allInto')}
                {groupSelect('', setAllGroups, t('allInto'), t('allIntoPick'))}
              </label>
            )}

            <ul className="grid gap-2">
              {rows.map((r) => {
                const bad = r.include && !rowOk(r);
                return (
                  <li
                    key={r.key}
                    className={`grid gap-2 rounded-2xl bg-card p-3 shadow-(--shadow-soft) ring-1 ${bad ? 'ring-danger' : 'ring-line'} ${r.include ? '' : 'opacity-60'}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex min-h-10 items-center gap-2 font-bold">
                        <input type="checkbox" className="size-6" checked={r.include} onChange={(e) => setRow(r.key, { include: e.target.checked })} />
                        {r.include ? t('willSave') : t('skip')}
                      </label>
                      <span
                        className={`ms-auto rounded-full px-3 py-1 text-sm font-bold ${r.match ? 'bg-info-tint text-info' : 'bg-ready-tint text-ready'}`}
                      >
                        {r.match ? t('onMenu', { price: formatMoney(r.match.price) }) : t('newDish')}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_9rem]">
                      <Input
                        className={field}
                        dir="ltr"
                        placeholder={admin('nameEn')}
                        aria-label={admin('nameEn')}
                        value={r.en}
                        disabled={Boolean(r.match)}
                        onChange={(e) => setRow(r.key, { en: e.target.value })}
                      />
                      <Input
                        className={field}
                        dir="rtl"
                        placeholder={admin('nameUr')}
                        aria-label={admin('nameUr')}
                        value={r.ur}
                        disabled={Boolean(r.match)}
                        onChange={(e) => setRow(r.key, { ur: e.target.value })}
                      />
                      <Input
                        className={`${field} num`}
                        dir="ltr"
                        inputMode="numeric"
                        placeholder={admin('price')}
                        aria-label={admin('price')}
                        value={r.price}
                        onChange={(e) => setRow(r.key, { price: e.target.value })}
                      />
                    </div>
                    {r.otherPrices.length > 0 && <p className="text-ink-soft">{t('otherPrices', { prices: r.otherPrices.map((p) => formatMoney(p)).join(', ') })}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {r.match ? (
                        <>
                          <span className="me-auto text-ink-soft">{t('matched', { name: localName(r.match.name, locale) })}</span>
                          <Button size="xs" onClick={() => setRow(r.key, { match: null, en: r.read.en, ur: r.read.ur, group: fallbackGroup, include: true })}>
                            {t('notThisDish')}
                          </Button>
                        </>
                      ) : (
                        <div className="min-w-48 flex-1">{groupSelect(r.group, (group) => setRow(r.key, { group }), admin('category'))}</div>
                      )}
                      <Button size="xs" variant="dangerOutline" icon="trash" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                        {admin('remove')}
                      </Button>
                    </div>
                    {bad && <p className="font-bold text-danger">{t('rowProblem')}</p>}
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" icon="plus" onClick={addBlankRow}>
                {t('addRow')}
              </Button>
              <Button size="sm" icon="camera" onClick={() => setStep({ kind: 'pick' })}>
                {t('otherPhoto')}
              </Button>
            </div>

            {error !== null && <Notice>{errorText(error)}</Notice>}
            <div className="flex flex-wrap gap-3">
              <Button className="flex-1" onClick={onClose} disabled={busy}>
                {common('cancel')}
              </Button>
              <Button variant="go" className="flex-1" icon="check" disabled={busy || !ready} onClick={save}>
                {t('save', { count: chosen.length })}
              </Button>
            </div>
          </>
        )}

        {step.kind === 'done' && (
          <>
            <Notice tone="success" title={t('savedTitle')}>
              {t('saved', { added: step.result.added, updated: step.result.updated, groups: step.result.categoriesAdded })}
            </Notice>
            <Button variant="go" icon="check" onClick={onClose}>
              {t('close')}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
