'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { pickText, type Locale, type LocalizedText } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useErrorText } from '@/lib/use-error-text';
import { getTickets, setLineReady, setTicketReady } from '../api/kitchen';
import type { KitchenBoard as Board, KitchenTicket } from '../types';

const POLL_MS = 5_000;
const name = (text: LocalizedText, locale: string) => pickText(text, locale as Locale, locale === 'en' ? undefined : 'ur');

/** Minutes waiting → colour: calm under 10, amber to 20, red after. */
function ageTone(minutes: number) {
  if (minutes >= 20) return 'bg-danger text-white';
  if (minutes >= 10) return 'bg-warn text-ink';
  return 'bg-topbar text-white';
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

  if (!board) return <p className="p-10 text-center text-2xl">{error ? errorText(error) : t('loading')}</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
      {error !== null && <p className="rounded-xl bg-danger-tint p-3 text-lg font-bold text-danger">{errorText(error)}</p>}
      {board.cooking.length === 0 ? (
        <p className="grid flex-1 place-items-center text-3xl font-bold text-ink-soft">{t('nothingToCook')}</p>
      ) : (
        <div className="grid flex-1 auto-rows-min content-start gap-3 overflow-y-auto sm:grid-cols-2 xl:grid-cols-4">
          {board.cooking.map((ticket) => (
            <Ticket key={ticket.orderId} ticket={ticket} now={now} onAct={act} />
          ))}
        </div>
      )}
      {board.ready.length > 0 && (
        <section className="shrink-0 rounded-2xl border-2 border-edge bg-card p-3">
          <h2 className="mb-2 text-lg font-black">{t('readyRecently')}</h2>
          <div className="flex gap-2 overflow-x-auto">
            {board.ready.map((ticket) => (
              <div key={ticket.orderId} className="flex shrink-0 items-center gap-2 rounded-xl bg-ok-tint px-3 py-2">
                <b className="text-lg">
                  <TicketLabel ticket={ticket} />
                </b>
                <Button size="xs" onClick={() => act(() => Promise.all(ticket.lines.map((l) => setLineReady(ticket.orderId, l.id, false))))}>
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
    <article className="flex flex-col overflow-hidden rounded-2xl border-2 border-edge bg-card">
      <header className={`flex items-center gap-2 px-3 py-2 ${ageTone(minutes)}`}>
        <b className="flex-1 text-xl">
          <TicketLabel ticket={ticket} />
        </b>
        <span className="num flex items-center gap-1 text-lg font-black">
          <Icon name="clock" size={20} /> {t('minutes', { count: minutes })}
        </span>
      </header>
      {(ticket.customerName || ticket.paid) && (
        <p className="border-b-2 border-line px-3 py-1 text-ink-soft">
          {ticket.customerName}
          {ticket.paid && <span className="ms-2 rounded bg-ok-tint px-1 font-bold text-ink">{t('paid')}</span>}
        </p>
      )}
      <ul className="grid flex-1 content-start">
        {ticket.lines.map((line) => {
          const done = line.status === 'ready';
          return (
            <li key={line.id} className="border-b border-line last:border-b-0">
              <button
                type="button"
                aria-pressed={done}
                onClick={() => onAct(() => setLineReady(ticket.orderId, line.id, !done))}
                className={`flex min-h-14 w-full items-start gap-3 px-3 py-2 text-start ${done ? 'bg-ok-tint text-ink-soft line-through' : ''}`}
              >
                <span className="num w-10 shrink-0 text-2xl font-black">{line.quantity}×</span>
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
                {done && <Icon name="check" size={28} className="text-go" />}
              </button>
            </li>
          );
        })}
      </ul>
      <Button variant="go" size="sm" className="m-2" icon="check" onClick={() => onAct(() => setTicketReady(ticket.orderId))}>
        {t('allReady')}
      </Button>
    </article>
  );
}
