'use client';

import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api-client';
import { saveSession } from '@/lib/session';
import { cn } from '@/lib/utils';
import { login } from '../api/staff';
import type { StaffTile } from '../types';
import { PinPad } from './pin-pad';

export function LoginForm({ staff }: { staff: StaffTile[] }) {
  const t = useTranslations();
  const router = useRouter();
  const [selected, setSelected] = useState<StaffTile | null>(staff[0] ?? null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      if (!selected) return;
      try {
        const session = await login(selected.id, pin);
        saveSession(session);
        router.push(session.role === 'kitchen' ? '/kitchen' : '/tables');
      } catch (e) {
        setPin('');
        // Only a 401 means the PIN is wrong; anything else (offline, DB down) is a server problem.
        setError(
          e instanceof ApiError && e.status === 401
            ? t('auth.wrongPin')
            : e instanceof ApiError && e.status === 429
              ? t('auth.tooManyTries')
              : t('common.serverDown'),
        );
      }
    });

  return (
    <div className="flex flex-1 gap-6 p-6">
      <section className="flex-1">
        <h2 className="mb-4 text-2xl font-extrabold">{t('auth.tapPhoto')}</h2>
        <div className="grid grid-cols-3 gap-4">
          {staff.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => { setSelected(s); setPin(''); setError(null); }}
              className={cn(
                'relative flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-card text-xl',
                selected?.id === s.id ? 'border-4 border-go bg-ok-tint' : 'border-line',
              )}
            >
              {selected?.id === s.id && (
                <span className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-go text-white">
                  <Icon name="check" size={22} stroke={3.5} />
                </span>
              )}
              <span className="grid size-24 place-items-center rounded-full text-5xl font-extrabold text-white" style={{ background: s.avatarColor }}>
                {s.name[0]}
              </span>
              <b>{s.name}</b>
              <span className="text-ink-soft">{t(`roles.${s.role}`)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="w-[440px] rounded-2xl border-2 border-line bg-card p-6">
        <h2 className="mb-4 text-2xl font-extrabold">{t('auth.enterPin')}</h2>
        <PinPad value={pin} onChange={(v) => { setPin(v); setError(null); }} />
        {error && <p role="alert" className="mt-4 rounded-xl border-2 border-danger bg-danger-tint p-3 font-bold text-danger">{error}</p>}
        <Button variant="go" icon="check" className="mt-4 w-full" disabled={pin.length < 4 || !selected || pending} onClick={submit}>
          {t('auth.startShift')}
        </Button>
      </section>
    </div>
  );
}
