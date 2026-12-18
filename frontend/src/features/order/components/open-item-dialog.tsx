'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { formatMoney } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export type OpenItemDraft = { name: string; price: number; quantity: number };

const box = 'h-14 rounded-xl border-2 border-edge bg-card px-4 text-xl md:text-xl';

/** Step 1 of an open item: what and how much. Step 2 (manager PIN) is the ManagerPinDialog. */
export function OpenItemDialog({ open, onCancel, onNext }: { open: boolean; onCancel: () => void; onNext: (item: OpenItemDraft) => void }) {
  const t = useTranslations('openItem');
  const common = useTranslations('common');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');

  const p = /^\d{1,7}$/.test(price.trim()) ? Number(price.trim()) : 0;
  const q = /^\d{1,2}$/.test(quantity.trim()) ? Number(quantity.trim()) : 0;
  const valid = name.trim().length >= 2 && p > 0 && q > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-4 rounded-3xl p-6 sm:max-w-lg">
        <DialogTitle className="text-3xl font-black">{t('title')}</DialogTitle>
        <p className="text-lg text-ink-soft">{t('help')}</p>
        <label className="grid gap-1 text-lg font-bold">
          {t('name')}
          <Input className={box} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-lg font-bold">
            {t('price')}
            <Input className={`${box} num`} dir="ltr" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className="grid gap-1 text-lg font-bold">
            {t('quantity')}
            <Input className={`${box} num`} dir="ltr" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
        {valid && <p className="num text-end text-2xl font-black">{formatMoney(p * q)}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button variant="go" className="flex-1" disabled={!valid} onClick={() => onNext({ name: name.trim(), price: p, quantity: q })}>
            {t('next')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
