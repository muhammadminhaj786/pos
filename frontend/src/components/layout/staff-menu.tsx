'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Link, useRouter } from '@/i18n/navigation';
import { clearSession } from '@/lib/session';
import { useSessionStaff } from '@/lib/use-session-staff';
import { LanguageChoices } from './language-switcher';

/**
 * Who is logged in. Wide screens: name, role, Manage and End shift right in the bar.
 * Phones and tablets: one round button with the person's first letter, which opens a sheet with
 * the same choices plus the language, so the bar never gets crowded. Hidden on the login screen.
 */
export function StaffMenu() {
  const t = useTranslations();
  const router = useRouter();
  const staff = useSessionStaff();
  const [open, setOpen] = useState(false);
  if (!staff) return null;

  const endShift = () => {
    setOpen(false);
    clearSession();
    router.replace('/login');
  };

  return (
    <>
      <div className="hidden items-center gap-2 xl:flex">
        <span className="flex items-center gap-2 ps-1">
          <span aria-hidden className="grid size-9 place-items-center rounded-full bg-white/15 font-bold">{staff.name.charAt(0)}</span>
          <span className="leading-tight">
            <b className="block">{staff.name}</b>
            <span className="text-sm text-white/65">{t(`roles.${staff.role}`)}</span>
          </span>
        </span>
        {staff.role === 'manager' && (
          <Link href="/admin" className="flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 font-bold hover:bg-white/15">
            <Icon name="settings" size={19} /> {t('admin.manage')}
          </Link>
        )}
        <button type="button" onClick={endShift} className="flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-3 font-bold hover:bg-white/15">
          <Icon name="logout" size={19} /> {t('common.logout')}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('common.menu')}
        className="flex min-h-11 items-center gap-2 rounded-xl bg-white/10 ps-1.5 pe-3 font-bold xl:hidden"
      >
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-white text-ink">{staff.name.charAt(0)}</span>
        <Icon name="menu" size={20} />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-5 sm:max-w-md">
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-14 place-items-center rounded-full bg-ink text-2xl font-bold text-white">{staff.name.charAt(0)}</span>
            <div>
              <DialogTitle>{staff.name}</DialogTitle>
              <DialogDescription>{t(`roles.${staff.role}`)}</DialogDescription>
            </div>
          </div>
          <section className="grid gap-2">
            <h3 className="text-base font-bold text-ink-soft">{t('common.language')}</h3>
            <LanguageChoices onChosen={() => setOpen(false)} />
          </section>
          <div className="grid gap-2">
            {staff.role === 'manager' && (
              <Button asChild>
                <Link href="/admin" onClick={() => setOpen(false)}>
                  <Icon name="settings" /> {t('admin.manage')}
                </Link>
              </Button>
            )}
            <Button variant="dangerOutline" icon="logout" onClick={endShift}>
              {t('common.logout')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
