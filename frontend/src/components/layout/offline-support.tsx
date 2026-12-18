'use client';

import { useEffect } from 'react';
import { isFeatureEnabled } from '@pos/shared/config';
import { ConnectionBanner } from './connection-banner';

/**
 * features.offlineMode: registers the service worker (public/sw.js) so the app and menu open
 * without a connection, and shows the retry banner. With the feature off, removes the worker.
 */
export function OfflineSupport() {
  const on = isFeatureEnabled('offlineMode');
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Service workers need https (or localhost) and a production build.
    if (on && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    } else {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    }
  }, [on]);
  return on ? <ConnectionBanner /> : null;
}
