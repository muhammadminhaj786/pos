'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { field } from '../lib/text';

/** "How many Chicken Biryani are left?" A number, or empty to stop counting. */
export function StockDialog({
  name,
  stock,
  error,
  onCancel,
  onSave,
}: {
  name: string;
  stock: number | null;
  error?: string | null;
  onCancel: () => void;
  onSave: (stock: number | null) => Promise<void>;
}) {
  const t = useTranslations('admin');
  const common = useTranslations('common');
  const [value, setValue] = useState(stock === null ? '' : String(stock));
  const [busy, setBusy] = useState(false);
  const trimmed = value.trim();
  const ok = trimmed === '' || /^\d{1,6}$/.test(trimmed);

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-4 rounded-3xl p-6 sm:max-w-md">
        <DialogTitle className="text-2xl font-extrabold">{t('stockQuestion', { name })}</DialogTitle>
        <DialogDescription className="text-lg">{t('stockHelp')}</DialogDescription>
        <Input
          className={`${field} num`}
          dir="ltr"
          inputMode="numeric"
          autoFocus
          placeholder={t('stockNotCounted')}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {error && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button
            variant="go"
            icon="check"
            className="flex-1"
            disabled={busy || !ok}
            onClick={async () => {
              setBusy(true);
              try {
                await onSave(trimmed === '' ? null : Number(trimmed));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
