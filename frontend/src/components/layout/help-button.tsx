'use client';

import { useState } from 'react';
import { useMessages, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';

export type HelpTopic = 'login' | 'tables' | 'order' | 'kitchen' | 'admin' | 'payment' | 'receipt' | 'offline';

/**
 * The Help button in the top bar. Opens short numbered steps for the screen you are on,
 * so a new staff member never has to guess what to do next. Same place on every screen.
 */
export function HelpButton({ topic }: { topic: HelpTopic }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const messages = useMessages();
  // Steps are numbered keys ("1", "2", …), so a missing translation falls back one step at a time.
  const steps = Object.entries(messages.help[topic])
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, step]) => step);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-1.5 rounded-xl bg-warn px-3 font-bold text-ink outline-none focus-visible:ring-4 focus-visible:ring-warn/50 sm:px-3.5"
      >
        <Icon name="help" size={22} />
        <span className="max-sm:sr-only">{t('common.help')}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 sm:max-w-lg">
          <DialogTitle>{t('help.title')}</DialogTitle>
          <DialogDescription className="sr-only">{t('help.title')}</DialogDescription>
          <ol className="grid gap-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="num grid size-9 shrink-0 place-items-center rounded-full bg-ok-tint text-lg font-bold text-go-dark ring-1 ring-go/20">
                  {i + 1}
                </span>
                <span className="pt-1 text-lg leading-snug">{step}</span>
              </li>
            ))}
          </ol>
          <Button variant="go" icon="check" onClick={() => setOpen(false)}>
            {t('help.gotIt')}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
