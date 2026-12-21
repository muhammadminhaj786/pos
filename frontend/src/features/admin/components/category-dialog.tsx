'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { field } from '../lib/text';
import type { Category } from '../types';

export type CategoryDraft = { name: { en: string; ur?: string }; icon: string; color: string };

/** Add or change a category: name in English and Urdu, an emoji and a stripe colour. */
export function CategoryDialog({
  category,
  error,
  onCancel,
  onSave,
}: {
  category: Category | null;
  error?: string | null;
  onCancel: () => void;
  onSave: (draft: CategoryDraft) => Promise<void>;
}) {
  const t = useTranslations('admin');
  const common = useTranslations('common');
  const [en, setEn] = useState(category?.name.en ?? '');
  const [ur, setUr] = useState(category?.name.ur ?? '');
  const [icon, setIcon] = useState(category?.icon ?? '🍽️');
  const [color, setColor] = useState(category?.color ?? '#0F766E');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await onSave({ name: { en: en.trim(), ...(ur.trim() && { ur: ur.trim() }) }, icon: icon.trim(), color });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-6 sm:max-w-lg">
        <DialogTitle className="text-2xl font-extrabold">{category ? t('editCategory') : t('addCategory')}</DialogTitle>
        <label className="grid gap-1 font-bold">
          {t('nameEn')}
          <Input className={field} dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} />
        </label>
        <label className="grid gap-1 font-bold">
          {t('nameUr')}
          <Input className={field} dir="rtl" value={ur} onChange={(e) => setUr(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 font-bold">
            {t('emoji')}
            <Input className={field} value={icon} onChange={(e) => setIcon(e.target.value)} />
          </label>
          <label className="grid gap-1 font-bold">
            {t('colour')}
            <input type="color" className="h-12 w-full rounded-xl border-[1.5px] border-edge/60 bg-card" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
        {error && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button variant="go" className="flex-1" icon="check" disabled={busy || !en.trim() || !icon.trim()} onClick={save}>
            {t('save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
