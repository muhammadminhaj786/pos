'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useErrorText } from '@/lib/use-error-text';
import * as adminApi from '../api/admin';
import type { AdminStaff } from '../types';
import { StaffDialog } from './staff-dialog';

/** Manager: everyone who can log in, their job, a new PIN, or "left the job". */
export function StaffAdmin() {
  const t = useTranslations('admin');
  const all = useTranslations();
  const errorText = useErrorText();
  const [staff, setStaff] = useState<AdminStaff[] | null>(null);
  const [editing, setEditing] = useState<{ member: AdminStaff | null } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    adminApi
      .listStaff()
      .then((list) => live && setStaff(list))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [version]);

  if (!staff) return <p className="p-10 text-center text-xl">{error ? errorText(error) : t('loading')}</p>;

  const open = (member: AdminStaff | null) => {
    setError(null);
    setEditing({ member });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-5">
      <div className="flex items-center">
        <h2 className="me-auto text-2xl font-extrabold">{t('nav.staff')}</h2>
        <Button size="sm" variant="go" icon="plus" onClick={() => open(null)}>
          {t('addStaff')}
        </Button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {staff.map((m) => (
          <li key={m.id} className={`flex items-center gap-3 rounded-2xl bg-card p-3 shadow-(--shadow-soft) ring-1 ring-line ${m.isActive ? '' : 'opacity-60'}`}>
            <span className="grid size-12 place-items-center rounded-full text-xl font-extrabold text-white" style={{ background: m.avatarColor }} aria-hidden>
              {m.name.slice(0, 1)}
            </span>
            <span className="flex-1">
              <b className="block text-lg">{m.name}</b>
              <span className="text-ink-soft">
                {all(`roles.${m.role}`)}
                {!m.isActive && ` · ${t('left')}`}
              </span>
            </span>
            <Button size="xs" onClick={() => open(m)}>
              {t('edit')}
            </Button>
          </li>
        ))}
      </ul>
      {editing && (
        <StaffDialog
          member={editing.member}
          error={error !== null ? errorText(error) : null}
          onCancel={() => setEditing(null)}
          onSave={async (draft) => {
            setError(null);
            try {
              if (editing.member) await adminApi.updateStaff(editing.member.id, draft);
              else await adminApi.createStaff({ ...draft, pin: draft.pin ?? '' });
              setEditing(null);
              setVersion((v) => v + 1);
            } catch (e) {
              setError(e);
            }
          }}
        />
      )}
    </div>
  );
}
