'use client';

import { useEffect } from 'react';
import type { Category, MenuItem } from '@pos/shared/schemas';
import { enabledLocales, isFeatureEnabled } from '@pos/shared/config';
import { api } from '@/lib/api-client';
import { saveMenu } from '@/lib/offline/menu-cache';
import { check, network } from '@/lib/offline/network';
import { outbox } from '@/lib/offline/outbox';
import { syncOutbox } from '@/lib/offline/sync';
import { getSessionToken } from '@/lib/session';
import { ConnectionBanner } from './connection-banner';

/** How often a tablet with saved orders checks whether the server is back. */
const SYNC_EVERY_MS = 20_000;
/** How often the saved copy of the menu (for offline orders) is refreshed. */
const MENU_EVERY_MS = 10 * 60_000;

/**
 * features.offlineMode:
 * - registers the service worker (public/sw.js), which keeps the app, the menu pictures and the
 *   offline order screen on the tablet, so they open without internet;
 * - keeps a copy of the menu on the tablet;
 * - sends orders saved offline as soon as the server can be reached again.
 * With the feature off, removes the worker.
 */
export function OfflineSupport() {
  const on = isFeatureEnabled('offlineMode');

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Service workers need https (or localhost) and a production build.
    if (on && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register(`/sw.js?locales=${enabledLocales.join(',')}`)
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          // Refresh the stored offline screen once per app start, while online (a new version may be live).
          if (navigator.onLine) reg.active?.postMessage({ type: 'precache' });
        })
        .catch(() => {});
    } else {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    }
  }, [on]);

  useEffect(() => {
    if (!on) return;
    let lastMenu = 0;
    const refreshMenu = async () => {
      if (!getSessionToken() || Date.now() - lastMenu < MENU_EVERY_MS) return;
      try {
        const [categories, items] = await Promise.all([api<Category[]>('/menu/categories'), api<MenuItem[]>('/menu/items')]);
        saveMenu({ categories, items });
        lastMenu = Date.now();
      } catch {
        // offline: keep the copy we have
      }
    };
    const tick = async () => {
      const waiting = outbox.pendingCount() > 0;
      if (!waiting && network.get() === 'online') return void refreshMenu();
      if (await check()) {
        if (waiting) await syncOutbox();
        await refreshMenu();
      }
    };
    void tick();
    const timer = setInterval(tick, SYNC_EVERY_MS);
    // Back online (Wi-Fi reconnected, or a request reached the server): send at once.
    const unsubscribe = network.subscribe(() => {
      if (network.get() === 'online' && outbox.pendingCount() > 0) void syncOutbox();
    });
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [on]);

  return on ? <ConnectionBanner /> : null;
}
