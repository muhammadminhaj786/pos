'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { searchCustomers } from '../api/customers';
import type { Customer, CustomerDraft } from '../types';

const field = 'h-14 rounded-xl border-2 border-edge bg-card px-4 text-xl md:text-xl';

/**
 * Who the order is for. Typing a phone number lists returning customers: one tap fills the form.
 * Address is required for delivery only.
 */
export function CustomerDialog({
  open,
  initial,
  needAddress,
  onCancel,
  onSave,
}: {
  open: boolean;
  initial: CustomerDraft | null;
  needAddress: boolean;
  onCancel: () => void;
  onSave: (customer: CustomerDraft) => Promise<void> | void;
}) {
  const t = useTranslations('customer');
  const common = useTranslations('common');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [matches, setMatches] = useState<Customer[]>([]);
  const [busy, setBusy] = useState(false);

  // Returning customers, a moment after typing stops.
  useEffect(() => {
    const digits = phone.replace(/\D/g, '');
    if (!open || digits.length < 4) return;
    let live = true;
    const timer = setTimeout(() => {
      searchCustomers(digits)
        .then((list) => live && setMatches(list))
        .catch(() => live && setMatches([]));
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [phone, open]);

  const digits = phone.replace(/\D/g, '');
  const shown = digits.length >= 4 ? matches.filter((m) => m.phone !== digits || m.name !== name) : [];
  const ready = digits.length >= 7 && name.trim() && (!needAddress || address.trim());

  const save = async () => {
    setBusy(true);
    try {
      await onSave({ name: name.trim(), phone: digits, ...(address.trim() && { address: address.trim() }) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-6 sm:max-w-xl">
        <DialogTitle className="text-3xl font-black">{t('title')}</DialogTitle>

        <label className="grid gap-1 text-lg font-bold">
          {t('phone')}
          <Input className={`${field} num`} dir="ltr" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>

        {shown.length > 0 && (
          <ul className="grid gap-2">
            {shown.slice(0, 4).map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPhone(m.phone);
                    setName(m.name);
                    setAddress(m.address ?? '');
                    setMatches([]);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border-2 border-line bg-paper p-3 text-start"
                >
                  <Icon name="check" size={22} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-lg">{m.name} · <span className="num" dir="ltr">{m.phone}</span></b>
                    {m.address && <span className="block truncate text-ink-soft">{m.address}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <label className="grid gap-1 text-lg font-bold">
          {t('name')}
          <Input className={field} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label className="grid gap-1 text-lg font-bold">
          {needAddress ? t('address') : t('addressOptional')}
          <textarea
            className="min-h-24 rounded-xl border-2 border-edge bg-card p-3 text-xl"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" onClick={onCancel}>
            <Icon name="back" size={28} /> {common('back')}
          </Button>
          <Button size="lg" variant="go" icon="check" disabled={!ready || busy} onClick={save}>
            {common('done')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
