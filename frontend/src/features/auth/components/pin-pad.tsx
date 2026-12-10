'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const PIN_LENGTH = 4;

export function PinPad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations('auth');
  const press = (d: string) => value.length < PIN_LENGTH && onChange(value + d);
  const key = 'grid h-20 place-items-center rounded-2xl border-2 border-edge bg-card text-4xl font-extrabold shadow-[0_3px_0_var(--color-line)] active:translate-y-0.5';

  return (
    <div>
      <div className="mb-5 flex justify-center gap-4" dir="ltr" aria-live="polite">
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={cn('size-6 rounded-full border-[3px]', i < value.length ? 'border-ink bg-ink' : 'border-edge')} />
        ))}
      </div>
      {/* Keypad stays left-to-right in every language, like a phone. */}
      <div className="num grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className={key} onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" className={cn(key, 'border-danger text-danger')} onClick={() => onChange('')} aria-label={t('clear')}>
          <Icon name="x" size={30} stroke={3} />
        </button>
        <button type="button" className={key} onClick={() => press('0')}>0</button>
        <button type="button" className={key} onClick={() => onChange(value.slice(0, -1))} aria-label={t('deleteDigit')}>
          <Icon name="del" size={30} />
        </button>
      </div>
    </div>
  );
}
