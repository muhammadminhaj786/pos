'use client';

import { useLocale } from 'next-intl';
import { ENABLED_LOCALES, LOCALE_META } from '@pos/shared/i18n';
import { usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

/** Big tap-friendly language pills, each written in its own language. */
export function LanguageSwitcher() {
  const current = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex gap-1 rounded-xl bg-white/10 p-1">
      {ENABLED_LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => router.replace(pathname, { locale: l })}
          className={cn(
            'min-h-11 rounded-lg px-3 text-base font-bold',
            l === current ? 'bg-warn text-ink' : 'text-white',
            LOCALE_META[l].script === 'latin' && 'font-sans',
          )}
        >
          {LOCALE_META[l].nativeName}
        </button>
      ))}
    </div>
  );
}
