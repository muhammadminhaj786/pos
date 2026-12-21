'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { StaffPatch } from '@pos/shared/schemas';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { field } from '../lib/text';
import type { AdminStaff, StaffRole } from '../types';

const roles: StaffRole[] = ['waiter', 'cashier', 'kitchen', 'manager'];

/**
 * Add a person (name, job, 4-digit PIN) or change one. Leaving the PIN empty when changing keeps the old PIN.
 * "Left the job" hides them from the login screen but keeps their name on old orders.
 */
export function StaffDialog({
  member,
  error,
  onCancel,
  onSave,
}: {
  member: AdminStaff | null;
  error?: string | null;
  onCancel: () => void;
  onSave: (draft: Required<Pick<StaffPatch, 'name' | 'role' | 'avatarColor'>> & StaffPatch) => Promise<void>;
}) {
  const t = useTranslations('admin');
  const all = useTranslations();
  const common = useTranslations('common');
  const [name, setName] = useState(member?.name ?? '');
  const [role, setRole] = useState<StaffRole>(member?.role ?? 'waiter');
  const [pin, setPin] = useState('');
  const [color, setColor] = useState(member?.avatarColor ?? '#0F766E');
  const [isActive, setActive] = useState(member?.isActive ?? true);
  const [busy, setBusy] = useState(false);

  const pinOk = /^\d{4}$/.test(pin) || (member !== null && pin === '');
  const ready = name.trim() && pinOk;

  const save = async () => {
    setBusy(true);
    try {
      await onSave({ name: name.trim(), role, avatarColor: color, ...(pin && { pin }), ...(member && { isActive }) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-6 sm:max-w-lg">
        <DialogTitle className="text-2xl font-extrabold">{member ? t('editStaff') : t('addStaff')}</DialogTitle>
        <label className="grid gap-1 font-bold">
          {t('staffName')}
          <Input className={field} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="grid gap-1 font-bold">
          {t('job')}
          <select className={field} value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {all(`roles.${r}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 font-bold">
          {member ? t('newPin') : t('pin')}
          <Input
            className={`${field} num tracking-[0.5em]`}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
          {member && <span className="text-base font-normal text-ink-soft">{t('newPinHelp')}</span>}
        </label>
        <label className="grid gap-1 font-bold">
          {t('colour')}
          <input type="color" className="h-12 w-full rounded-xl border-[1.5px] border-edge/60 bg-card" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        {member && (
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" className="size-6" checked={!isActive} onChange={(e) => setActive(!e.target.checked)} />
            {t('leftJob')}
          </label>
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
