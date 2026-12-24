'use client';

import { useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatMoney, isFeatureEnabled } from '@pos/shared/config';
import { pickText, type Locale } from '@pos/shared/i18n';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Notice } from '@/components/ui/notice';
import { StatusChip } from '@/components/ui/status-chip';
import { PreBillSheet } from '@/components/print/pre-bill';
import { Link } from '@/i18n/navigation';
import { deviceName } from '@/lib/offline/device';
import { check, network } from '@/lib/offline/network';
import { outbox, type OutboxEntry } from '@/lib/offline/outbox';
import { slipFromEntry } from '@/lib/offline/slip';
import { retryEntry, syncOutbox } from '@/lib/offline/sync';
import { useSessionStaff } from '@/lib/use-session-staff';
import { cn } from '@/lib/utils';

const EMPTY: OutboxEntry[] = [];
const useNet = () => useSyncExternalStore(network.subscribe, network.get, () => 'online' as const);
const useOutbox = () => useSyncExternalStore(outbox.subscribe, outbox.list, () => EMPTY);

/**
 * Offline mode: a small button in the top bar. Green "Online" when all is well, amber "Offline" when
 * the server cannot be reached, and the number of orders saved on this tablet that still have to be sent.
 * Tapping it lists those orders: send now, reprint a slip, or take orders offline.
 */
export function SyncStatus() {
  const staff = useSessionStaff();
  if (!isFeatureEnabled('offlineMode') || !staff) return null;
  return <SyncStatusButton />;
}

function SyncStatusButton() {
  const t = useTranslations('offline');
  const net = useNet();
  const entries = useOutbox();
  const [open, setOpen] = useState(false);
  const pending = entries.filter((e) => e.state === 'pending').length;
  const failed = entries.filter((e) => e.state === 'failed').length;
  const offline = net === 'offline';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={offline ? t('offline') : t('online')}
        className={cn(
          'flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 font-bold outline-none focus-visible:ring-4 focus-visible:ring-white/40',
          offline ? 'bg-warn text-ink' : failed ? 'bg-danger text-white' : 'bg-white/10 text-white hover:bg-white/15',
          // Phones: only shown when something needs attention (offline, or orders waiting), to keep the bar readable.
          !offline && !pending && !failed && 'max-sm:hidden',
        )}
      >
        <Icon name={offline ? 'wifiOff' : 'wifi'} size={19} />
        <span className={cn(offline || pending || failed ? '' : 'max-lg:sr-only')}>{offline ? t('offline') : t('online')}</span>
        {(pending > 0 || failed > 0) && (
          <span className={cn('num grid min-w-6 place-items-center rounded-full px-1.5 text-sm', offline ? 'bg-ink text-white' : 'bg-white text-ink')}>
            {pending + failed}
          </span>
        )}
      </button>
      {open && <SyncSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function SyncSheet({ onClose }: { onClose: () => void }) {
  const t = useTranslations('offline');
  const locale = useLocale() as Locale;
  const net = useNet();
  const entries = useOutbox();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'warning' | 'error'; text: string } | null>(null);
  const [reprint, setReprint] = useState<OutboxEntry | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const pending = entries.filter((e) => e.state === 'pending');
  const offline = net === 'offline';

  const sendNow = async () => {
    setBusy(true);
    setMessage(null);
    const reachable = await check();
    if (!reachable) {
      setMessage({ tone: 'warning', text: t('stillOffline') });
      setBusy(false);
      return;
    }
    const r = await syncOutbox();
    if (r.stoppedBy === 'login') setMessage({ tone: 'warning', text: t('needLogin') });
    else if (r.stoppedBy === 'offline') setMessage({ tone: 'warning', text: t('stillOffline') });
    else if (r.failed > 0) setMessage({ tone: 'error', text: t('someRefused', { count: r.failed }) });
    else setMessage({ tone: 'success', text: t('allSent', { count: r.sent }) });
    setBusy(false);
  };

  if (reprint) {
    return <PreBillSheet data={slipFromEntry(reprint, deviceName())} title={t('slipTitle')} onDone={() => setReprint(null)} />;
  }

  const sorted = [...entries].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-4 overflow-y-auto sm:max-w-lg">
        <div className="flex items-center gap-3">
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-full', offline ? 'bg-warn text-ink' : 'bg-ready text-white')}>
            <Icon name={offline ? 'wifiOff' : 'wifi'} size={24} />
          </span>
          <div>
            <DialogTitle>{offline ? t('offlineTitle') : t('onlineTitle')}</DialogTitle>
            <DialogDescription>{offline ? t('offlineHint') : pending.length ? t('waitingHint', { count: pending.length }) : t('allClear')}</DialogDescription>
          </div>
        </div>

        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="go" icon="send" disabled={busy || pending.length === 0} onClick={sendNow}>
            {busy ? t('sending') : t('sendNow')}
          </Button>
          <Button asChild>
            <Link href="/offline" onClick={onClose}>
              <Icon name="wifiOff" /> {t('takeOffline')}
            </Link>
          </Button>
        </div>

        <section className="grid gap-2">
          <h3 className="text-base font-bold text-ink-soft">{t('savedOrders')}</h3>
          {sorted.length === 0 ? (
            <p className="rounded-xl bg-line/40 p-4 text-center text-ink-soft">{t('noSaved')}</p>
          ) : (
            <ul className="grid gap-2">
              {sorted.map((e) => (
                <li key={e.ref} className="grid gap-2 rounded-xl border border-line bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="num text-start text-lg font-extrabold">{e.slipNo}</p>
                      <p className="text-ink-soft">
                        {e.target.type === 'dine_in' ? t('table', { table: e.target.tableNo }) : t(e.target.type)} ·{' '}
                        {t('items', { count: e.lines.reduce((s, l) => s + l.quantity, 0) })} · <span className="num">{formatMoney(e.total)}</span>
                      </p>
                      <p className="truncate text-sm text-ink-soft">{e.lines.map((l) => pickText(l.name, locale, 'en')).join(', ')}</p>
                    </div>
                    {e.state === 'synced' ? (
                      <StatusChip tone="ready" icon="check" size="sm">
                        {t('sentAs', { number: String(e.serverNumber ?? '').padStart(4, '0') })}
                      </StatusChip>
                    ) : e.state === 'failed' ? (
                      <StatusChip tone="danger" icon="alert" size="sm">
                        {t('refused')}
                      </StatusChip>
                    ) : (
                      <StatusChip tone="busy" icon="clock" size="sm">
                        {t('waiting')}
                      </StatusChip>
                    )}
                  </div>
                  {e.state === 'failed' && e.error && <p className="text-sm text-danger">{e.error}</p>}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" icon="printer" onClick={() => setReprint(e)}>
                      {t('reprint')}
                    </Button>
                    {e.state === 'failed' && (
                      <>
                        <Button size="sm" icon="send" onClick={() => void retryEntry(e.ref)}>
                          {t('tryAgain')}
                        </Button>
                        {confirmRemove === e.ref ? (
                          <Button size="sm" variant="dangerOutline" icon="trash" onClick={() => outbox.remove(e.ref)}>
                            {t('yesRemove')}
                          </Button>
                        ) : (
                          <Button size="sm" variant="quiet" icon="trash" onClick={() => setConfirmRemove(e.ref)}>
                            {t('remove')}
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
