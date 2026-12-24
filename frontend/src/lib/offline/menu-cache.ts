import type { Category, MenuItem } from '@pos/shared/schemas';

export type CachedMenu = { categories: Category[]; items: MenuItem[] };

/**
 * Offline mode: the last menu this tablet saw, so the offline order screen can show dishes and
 * prices without the server. Saved every time an order screen opens with a fresh menu.
 */
const KEY = 'pos_offline_menu_v1';

type Saved = { menu: CachedMenu; savedAt: string };

export function saveMenu(menu: CachedMenu) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ menu, savedAt: new Date().toISOString() } satisfies Saved));
  } catch {
    // Storage full or blocked: the offline screen will say there is no saved menu.
  }
}

export function loadMenu(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    return Array.isArray(saved?.menu?.items) && Array.isArray(saved?.menu?.categories) ? saved : null;
  } catch {
    return null;
  }
}
