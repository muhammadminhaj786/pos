'use client';

import { useEffect, useRef } from 'react';

/**
 * While `open`, the phone's (or browser's) back button closes the sheet instead of leaving the screen.
 * Adds one history entry when the sheet opens and removes it when the sheet closes another way.
 * The entry copies Next.js's own history state, so the router treats it as the same page.
 */
export function useBackCloses(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    window.history.pushState({ ...(window.history.state ?? {}), posSheet: true }, '');
    let poppedByBack = false;
    const onPop = () => {
      poppedByBack = true;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Closed with the on-screen button: take our entry off again.
      if (!poppedByBack && window.history.state?.posSheet) window.history.back();
    };
  }, [open]);
}
