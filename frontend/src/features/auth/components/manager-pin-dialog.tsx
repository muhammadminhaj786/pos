'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { getSessionStaff } from '@/lib/session';
import { useErrorText } from '@/lib/use-error-text';
import { cn } from '@/lib/utils';
import { getStaff } from '../api/staff';
import type { StaffTile } from '../types';
import { PinPad } from './pin-pad';

export type ManagerApproval = { managerId: string; managerPin: string };

/** True when the person logged in is a manager: they approve their own actions, no PIN dialog. */
export const isManagerLoggedIn = () => getSessionStaff()?.role === 'manager';

/**
 * "Manager, please enter your PIN" for protected actions (removing sent food, cancelling, discounts).
 * Optional quick reasons: the chosen reason is passed to onApprove.
 * onApprove throws on a wrong PIN; the dialog shows the error and stays open.
 */
export function ManagerPinDialog({
  open,
  title,
  description,
  reasons,
  needPin = true,
  danger = true,
  confirmLabel,
  onCancel,
  onApprove,
}: {
  open: boolean;
  title: string;
  description?: string;
  /** Quick reasons to choose from (one is required when given). */
  reasons?: string[];
  /** false = only ask for the reason (a manager is logged in, or no food was sent yet). */
  needPin?: boolean;
  danger?: boolean;
  confirmLabel: string;
  onCancel: () => void;
  onApprove: (approval: ManagerApproval | undefined, reason: string | undefined) => Promise<void>;
}) {
  const t = useTranslations();
  const errorText = useErrorText();
  const [managers, setManagers] = useState<StaffTile[]>([]);
  const [managerId, setManagerId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [reason, setReason] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !needPin) return;
    let live = true;
    getStaff()
      .then((all) => {
        if (!live) return;
        const list = all.filter((s) => s.role === 'manager');
        setManagers(list);
        setManagerId((id) => id ?? list[0]?.id ?? null);
      })
      .catch((e) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
    // errorText is stable enough; reload only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, needPin]);

  const reset = () => {
    setPin('');
    setReason(undefined);
    setError(null);
    setBusy(false);
  };

  const ready = (!reasons || reason) && (!needPin || (managerId && pin.length === 4));

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onApprove(needPin && managerId ? { managerId, managerPin: pin } : undefined, reason);
      reset();
    } catch (e) {
      setPin('');
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          onCancel();
        }
      }}
    >
      <DialogContent className="max-h-[95dvh] gap-4 overflow-y-auto rounded-3xl p-6 sm:max-w-xl">
        <DialogTitle className="text-center text-3xl font-extrabold">{title}</DialogTitle>
        {description && <DialogDescription className="text-center text-lg">{description}</DialogDescription>}

        {reasons && (
          <div className="grid grid-cols-2 gap-2">
            {reasons.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={cn('min-h-14 rounded-xl border-[1.5px] px-3 text-lg font-bold', reason === r ? 'border-go bg-ok-tint ring-2 ring-go/20' : 'border-edge bg-card')}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        {needPin && (
          <>
            <p className="text-center text-lg font-bold">{t('manager.askManager')}</p>
            {managers.length > 1 && (
              <div className="flex flex-wrap justify-center gap-2">
                {managers.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setManagerId(m.id)}
                    className={cn('min-h-12 rounded-xl border-[1.5px] px-4 font-bold', managerId === m.id ? 'border-go bg-ok-tint ring-2 ring-go/20' : 'border-edge/60')}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            )}
            {managers.length === 1 && <p className="text-center text-xl font-extrabold">{managers[0]!.name}</p>}
            <PinPad value={pin} onChange={(v) => { setPin(v); setError(null); }} />
          </>
        )}

        {error && <p role="alert" className="rounded-2xl border border-danger/35 bg-danger-tint px-4 py-3 text-base font-bold text-danger">{error}</p>}

        <div className="grid grid-cols-2 gap-3">
          <Button size="lg" onClick={() => { reset(); onCancel(); }}>
            <Icon name="back" size={28} /> {t('common.back')}
          </Button>
          <Button size="lg" variant={danger ? 'danger' : 'go'} disabled={!ready || busy} onClick={confirm}>
            <Icon name={danger ? 'trash' : 'check'} size={28} /> {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
