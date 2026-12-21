'use client';

import { useRef, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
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
  const pinRef = useRef<HTMLElement>(null);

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
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-3 sm:p-5 lg:flex-row lg:items-start lg:gap-6 lg:p-6">
      <section className="flex-1">
        <h2 className="mb-3 flex items-center gap-2 text-xl font-bold">
          <span className="num grid size-8 place-items-center rounded-full bg-ink text-base text-white">1</span>
          {t('auth.tapPhoto')}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {staff.map((s) => {
            const on = selected?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSelected(s);
                  setPin('');
                  setError(null);
                  // Phones: the PIN pad is below the list, so bring it into view.
                  if (window.matchMedia('(max-width: 1023px)').matches) pinRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={cn(
                  'relative flex min-h-36 flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center outline-none transition-[transform,box-shadow] active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-info/40 sm:min-h-44',
                  on ? 'bg-ok-tint shadow-(--shadow-lift) ring-2 ring-go' : 'bg-card shadow-(--shadow-soft) ring-1 ring-line',
                )}
              >
                {on && (
                  <span className="absolute end-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-go text-white">
                    <Icon name="check" size={18} stroke={3.5} />
                  </span>
                )}
                <span
                  className="grid size-16 place-items-center rounded-full text-3xl font-extrabold text-white shadow-(--shadow-soft) ring-4 ring-card sm:size-20 sm:text-4xl"
                  style={{ background: s.avatarColor }}
                >
                  {s.name[0]}
                </span>
                <b className="text-lg leading-tight">{s.name}</b>
                <span className="text-sm text-ink-soft">{t(`roles.${s.role}`)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section ref={pinRef} className="scroll-mt-20 rounded-3xl bg-card p-4 shadow-(--shadow-lift) ring-1 ring-line sm:p-6 lg:sticky lg:top-20 lg:w-[400px]">
        <h2 className="mb-1 flex items-center gap-2 text-xl font-bold">
          <span className="num grid size-8 place-items-center rounded-full bg-ink text-base text-white">2</span>
          {t('auth.enterPin')}
        </h2>
        {selected && <p className="mb-4 ps-10 text-base text-ink-soft">{selected.name}</p>}
        <PinPad value={pin} onChange={(v) => { setPin(v); setError(null); }} />
        {error && <Notice className="mt-4">{error}</Notice>}
        <Button variant="go" size="lg" icon="check" className="mt-4 w-full" disabled={pin.length < 4 || !selected || pending} onClick={submit}>
          {t('auth.startShift')}
        </Button>
      </section>
    </div>
  );
}
