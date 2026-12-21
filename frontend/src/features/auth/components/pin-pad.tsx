'use client';

import { useTranslations } from 'next-intl';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

const PIN_LENGTH = 4;

export function PinPad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations('auth');
  const press = (d: string) => value.length < PIN_LENGTH && onChange(value + d);
  const key =
    'grid h-16 place-items-center rounded-2xl bg-paper text-3xl font-bold text-ink ring-1 ring-line outline-none transition-[transform,background-color] active:scale-95 active:bg-line/70 focus-visible:ring-4 focus-visible:ring-info/40 sm:h-[4.5rem]';

  return (
    <div>
      <div className="mb-5 flex justify-center gap-4" dir="ltr" aria-live="polite">
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={cn('size-5 rounded-full border-2 transition-colors', i < value.length ? 'border-ink bg-ink' : 'border-edge/60 bg-card')} />
        ))}
      </div>
      {/* Keypad stays left-to-right in every language, like a phone. */}
      <div className="num grid grid-cols-3 gap-2.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className={key} onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" className={cn(key, 'bg-card text-danger')} onClick={() => onChange('')} aria-label={t('clear')}>
          <Icon name="x" size={30} stroke={3} />
        </button>
        <button type="button" className={key} onClick={() => press('0')}>0</button>
        <button type="button" className={cn(key, 'bg-card')} onClick={() => onChange(value.slice(0, -1))} aria-label={t('deleteDigit')}>
          <Icon name="del" size={30} />
        </button>
      </div>
    </div>
  );
}
