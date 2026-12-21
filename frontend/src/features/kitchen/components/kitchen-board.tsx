'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { pickText, type Locale, type LocalizedText } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { StatusChip } from '@/components/ui/status-chip';
import { useErrorText } from '@/lib/use-error-text';
import { getTickets, setLineReady, setTicketReady } from '../api/kitchen';
import type { KitchenBoard as Board, KitchenTicket } from '../types';

const POLL_MS = 5_000;
const name = (text: LocalizedText, locale: string) => pickText(text, locale as Locale, locale === 'en' ? undefined : 'ur');

/** Minutes waiting → colour: calm under 10, amber to 20, red after. */
function ageTone(minutes: number) {
  if (minutes >= 20) return 'bg-danger text-white';
  if (minutes >= 10) return 'bg-warn text-ink';
  return 'bg-ink text-white';
}

/**
 * Kitchen screen. Tickets oldest first. Tap a dish when it is ready; "All ready" finishes the ticket.
 * Finished tickets stay in a strip for a few minutes, so a wrong tap can be undone.
 */
export function KitchenBoard() {
  const t = useTranslations('kitchen');
  const errorText = useErrorText();
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);
  // Set when tickets arrive (reading the clock while prerendering is not allowed).
  const [now, setNow] = useState(0);

  useEffect(() => {
    let live = true;
    const load = () =>
      getTickets()
        .then((b) => {
          if (!live) return;
          setBoard(b);
          setError(null);
          setNow(Date.now());
        })
        .catch((e) => live && setError(e));
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [version]);

  const act = async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch (e) {
      setError(e);
    }
    setVersion((v) => v + 1);
  };

  if (!board)
    return error ? (
      <Notice className="m-4">{errorText(error)}</Notice>
    ) : (
      <p className="grid flex-1 place-items-center text-xl text-ink-soft">{t('loading')}</p>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4">
      {error !== null && <Notice>{errorText(error)}</Notice>}
      {board.cooking.length === 0 ? (
        <EmptyState emoji="👨‍🍳" title={t('nothingToCook')} className="flex-1 content-center" />
      ) : (
        <div className="grid flex-1 auto-rows-min content-start gap-3 overflow-y-auto sm:grid-cols-2 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-4">
          {board.cooking.map((ticket) => (
            <Ticket key={ticket.orderId} ticket={ticket} now={now} onAct={act} />
          ))}
        </div>
      )}
      {board.ready.length > 0 && (
        <section className="shrink-0 rounded-2xl bg-card p-3 shadow-(--shadow-soft) ring-1 ring-line">
          <h2 className="mb-2 text-base font-bold text-ink-soft">{t('readyRecently')}</h2>
          <div className="flex gap-2 overflow-x-auto">
            {board.ready.map((ticket) => (
              <div key={ticket.orderId} className="flex shrink-0 items-center gap-2 rounded-xl bg-ready-tint py-1.5 ps-3 pe-1.5 ring-1 ring-ready/30">
                <Icon name="check" size={18} stroke={3} className="text-ready" />
                <b className="text-base">
                  <TicketLabel ticket={ticket} />
                </b>
                <Button size="xs" variant="outline" onClick={() => act(() => Promise.all(ticket.lines.map((l) => setLineReady(ticket.orderId, l.id, false))))}>
                  {t('undo')}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TicketLabel({ ticket }: { ticket: KitchenTicket }) {
  const t = useTranslations('kitchen');
  const where =
    ticket.type === 'dine_in' ? t('table', { no: ticket.tableNo ?? 0 }) : ticket.type === 'takeaway' ? t('takeaway') : t('delivery');
  return (
    <>
      {where} <span className="num">#{String(ticket.number).padStart(4, '0')}</span>
    </>
  );
}

function Ticket({ ticket, now, onAct }: { ticket: KitchenTicket; now: number; onAct: (work: () => Promise<unknown>) => void }) {
  const t = useTranslations('kitchen');
  const locale = useLocale();
  const minutes = ticket.waitingSince ? Math.max(0, Math.floor((now - Date.parse(ticket.waitingSince)) / 60_000)) : 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-(--shadow-soft) ring-1 ring-line">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <b className="flex-1 text-xl">
          <TicketLabel ticket={ticket} />
        </b>
        <span className={`num flex min-h-9 items-center gap-1 rounded-full px-3 text-base font-extrabold ${ageTone(minutes)}`}>
          <Icon name="clock" size={17} stroke={2.75} /> {t('minutes', { count: minutes })}
        </span>
      </header>
      {(ticket.customerName || ticket.paid) && (
        <p className="flex items-center gap-2 border-b border-line px-4 py-1.5 text-ink-soft">
          {ticket.customerName}
          {ticket.paid && (
            <StatusChip tone="brand" icon="check" size="sm">
              {t('paid')}
            </StatusChip>
          )}
        </p>
      )}
      <ul className="grid flex-1 content-start">
        {ticket.lines.map((line) => {
          const done = line.status === 'ready';
          return (
            <li key={line.id} className="border-b border-line/70 last:border-b-0">
              <button
                type="button"
                aria-pressed={done}
                onClick={() => onAct(() => setLineReady(ticket.orderId, line.id, !done))}
                className={`flex min-h-14 w-full items-start gap-3 px-4 py-2.5 text-start transition-colors ${done ? 'bg-ready-tint text-ink-soft line-through' : 'hover:bg-paper'}`}
              >
                <span className="num grid h-9 min-w-10 shrink-0 place-items-center rounded-lg bg-paper px-1 text-xl font-extrabold ring-1 ring-line">{line.quantity}×</span>
                <span className="flex-1">
                  <b className="block text-xl">{name(line.name, locale)}</b>
                  {line.choices.length > 0 && <span className="block text-lg">{line.choices.map((c) => name(c, locale)).join(' · ')}</span>}
                  {line.dealItems.map((d, i) => (
                    <span key={i} className="block text-lg font-bold">
                      {d.quantity}× {name(d.name, locale)}
                    </span>
                  ))}
                  {line.note && <span className="mt-1 block w-fit rounded bg-warn-tint px-1 text-lg font-bold text-ink no-underline">{line.note}</span>}
                </span>
                <span
                  aria-hidden
                  className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-ready text-white' : 'ring-2 ring-edge/50 ring-inset'}`}
                >
                  {done && <Icon name="check" size={18} stroke={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Button variant="go" size="sm" className="m-3 mt-auto" icon="check" onClick={() => onAct(() => setTicketReady(ticket.orderId))}>
        {t('allReady')}
      </Button>
    </article>
  );
}
