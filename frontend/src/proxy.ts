import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

/** Adds the language prefix (/ur, /bal, /en) and redirects bare URLs to it. */
export default createMiddleware(routing);

export const config = {
  // Skip API, Next internals, and files with an extension (images, fonts, …).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
