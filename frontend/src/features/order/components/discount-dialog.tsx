'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { orderTotals, type DiscountInput } from '@pos/shared';
import { formatMoney } from '@pos/shared/config';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const QUICK_PERCENTS = [5, 10, 15, 20, 25, 50];

/** Step 1 of a discount: how much. Step 2 (manager PIN + reason) is the ManagerPinDialog. */
export function DiscountDialog({
  open,
  subtotal,
  onCancel,
  onNext,
}: {
  open: boolean;
  subtotal: number;
  onCancel: () => void;
  onNext: (discount: DiscountInput) => void;
}) {
  const t = useTranslations('discount');
  const common = useTranslations('common');
  const [kind, setKind] = useState<DiscountInput['kind']>('percent');
  const [value, setValue] = useState('');

  const n = /^\d+$/.test(value.trim()) ? Number(value.trim()) : 0;
  const valid = n > 0 && (kind === 'amount' || n <= 100);
  const preview = orderTotals([{ unitPrice: subtotal, quantity: 1 }], valid ? { kind, value: n } : null);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-4 rounded-3xl p-6 sm:max-w-lg">
        <DialogTitle className="text-3xl font-extrabold">{t('title')}</DialogTitle>
        <div className="grid grid-cols-2 gap-2">
          {(['percent', 'amount'] as const).map((k) => (
            <Button
              key={k}
              size="sm"
              aria-pressed={kind === k}
              className={cn(kind === k && 'border-ink bg-ok-tint')}
              onClick={() => {
                setKind(k);
                setValue('');
              }}
            >
              {t(k)}
            </Button>
          ))}
        </div>
        {kind === 'percent' && (
          <div className="grid grid-cols-3 gap-2">
            {QUICK_PERCENTS.map((p) => (
              <Button key={p} size="sm" aria-pressed={n === p} className={cn('num', n === p && 'border-ink bg-ok-tint')} onClick={() => setValue(String(p))}>
                {p}%
              </Button>
            ))}
          </div>
        )}
        <label className="grid gap-1 text-lg font-bold">
          {kind === 'percent' ? t('percentLabel') : t('amountLabel')}
          <Input className="num h-14 rounded-xl border-[1.5px] border-edge/60 bg-card px-4 text-2xl md:text-2xl" dir="ltr" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} />
        </label>
        <div className="grid gap-1 rounded-xl bg-paper p-3 text-lg">
          <div className="flex justify-between">
            <span>{t('before')}</span>
            <span className="num">{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>{t('off')}</span>
            <span className="num">−{formatMoney(preview.discount)}</span>
          </div>
          <div className="flex justify-between text-2xl font-extrabold">
            <span>{t('after')}</span>
            <span className="num">{formatMoney(preview.total)}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button variant="go" className="flex-1" disabled={!valid} onClick={() => onNext({ kind, value: n })}>
            {t('next')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
