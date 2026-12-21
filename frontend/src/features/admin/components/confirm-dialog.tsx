'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

/** "Delete Kheer?" with a red Yes and a calm No. */
export function ConfirmDialog({
  title,
  body,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  body?: string;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const t = useTranslations('admin');
  const common = useTranslations('common');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="gap-4 rounded-3xl p-6 sm:max-w-md">
        <DialogTitle className="text-2xl font-extrabold">{title}</DialogTitle>
        {body && <DialogDescription className="text-lg">{body}</DialogDescription>}
        {error && <p className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}
        <div className="flex gap-3">
          <Button className="flex-1" onClick={onCancel}>
            {common('cancel')}
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            icon="trash"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
          >
            {t('yesDelete')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
