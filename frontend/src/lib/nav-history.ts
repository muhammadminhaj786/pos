/**
 * Remembers whether this tablet came to the current screen from another screen of the app,
 * so a Back button can use the browser's history (it goes back exactly where staff came from)
 * and only falls back to a fixed screen when the page was opened directly.
 */
let previous: string | null = null;
let current: string | null = null;

export function recordPath(path: string) {
  if (path === current) return;
  previous = current;
  current = path;
}

/** True when there is an app screen to go back to (never the login screen). */
export function canGoBack(): boolean {
  return previous !== null && !/\/login(\/|$)/.test(previous);
}
