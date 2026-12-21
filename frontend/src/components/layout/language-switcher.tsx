'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_META, type Locale } from '@pos/shared/i18n';
import { enabledLocales } from '@pos/shared/config';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();
  return (l: Locale) => router.replace(pathname, { locale: l });
}

/** Big language buttons, each written in its own language. Used inside menus and dialogs. */
export function LanguageChoices({ onChosen }: { onChosen?: () => void }) {
  const current = useLocale();
  const go = useSwitchLocale();
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
      {enabledLocales.map((l) => {
        const on = l === current;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={on}
            onClick={() => {
              go(l);
              onChosen?.();
            }}
            className={cn(
              'flex min-h-14 items-center justify-center gap-2 rounded-xl border-[1.5px] px-3 text-lg font-bold',
              on ? 'border-go bg-ok-tint text-ink' : 'border-edge/60 bg-card text-ink',
              LOCALE_META[l].script === 'latin' && 'font-sans',
            )}
          >
            {on && <Icon name="check" size={18} stroke={3} className="text-go" />}
            {LOCALE_META[l].nativeName}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Language in the top bar. Wide screens: a row of pills. Phones: one globe button with the current language,
 * which opens the same choices in a sheet. Hidden if only one language is on.
 */
export function LanguageSwitcher() {
  const t = useTranslations('common');
  const current = useLocale() as Locale;
  const go = useSwitchLocale();
  const [open, setOpen] = useState(false);

  if (enabledLocales.length < 2) return null;

  return (
    <>
      <div className="hidden gap-0.5 rounded-xl bg-white/10 p-1 lg:flex">
        {enabledLocales.map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={l === current}
            onClick={() => go(l)}
            className={cn(
              'min-h-10 rounded-lg px-3 text-base font-bold transition-colors',
              l === current ? 'bg-white text-ink' : 'text-white/85 hover:bg-white/10',
              LOCALE_META[l].script === 'latin' && 'font-sans',
            )}
          >
            {LOCALE_META[l].nativeName}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 font-bold lg:hidden"
        aria-label={t('chooseLanguage')}
      >
        <Icon name="globe" size={20} />
        <span lang={current} className={cn('max-sm:hidden', LOCALE_META[current].script === 'latin' && 'font-sans')}>
          {LOCALE_META[current].nativeName}
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-4 sm:max-w-md">
          <DialogTitle>{t('chooseLanguage')}</DialogTitle>
          <DialogDescription className="sr-only">{t('chooseLanguage')}</DialogDescription>
          <LanguageChoices onChosen={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
