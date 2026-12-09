import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconName } from './icon';

const variants = {
  /** The ONE main action on a screen (Send / Pay / Finish). */
  go: 'bg-go text-white shadow-[0_4px_0_var(--color-go-dark)] active:translate-y-0.5 active:shadow-none',
  outline: 'bg-card text-ink border-2 border-edge active:bg-paper',
  danger: 'bg-danger text-white active:brightness-90',
  dangerOutline: 'bg-card text-danger border-2 border-danger active:bg-danger-tint',
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  icon?: IconName;
  /** Optional second line, e.g. English under Urdu. */
  hint?: ReactNode;
};

export function Button({ variant = 'outline', icon, hint, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      className={cn(
        // min 64px touch target (design rule #2)
        'inline-flex min-h-16 items-center justify-center gap-3 rounded-2xl px-5 text-xl font-extrabold transition disabled:opacity-40',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon && <Icon name={icon} size={28} />}
      <span className="flex flex-col items-start leading-tight">
        {children}
        {hint && <span className="text-sm font-semibold opacity-80">{hint}</span>}
      </span>
    </button>
  );
}
