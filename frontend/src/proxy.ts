import { NextResponse, type NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { SESSION_COOKIE, tokenExpired } from './lib/session';

const intl = createMiddleware(routing);

/** Screens anyone may open without logging in (the part after the language). */
const PUBLIC_PATHS = ['/login'];

/**
 * 1. Adds the language prefix (/ur, /bal, /en) and redirects bare URLs to it.
 * 2. Sends tablets with no session (or an expired one) to /{locale}/login.
 *    This only decides where to go; the API checks the token's signature on every call.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first = '', ...rest] = pathname.split('/');
  const locale = (routing.locales as readonly string[]).includes(first) ? first : null;

  if (locale) {
    const inner = `/${rest.join('/')}`;
    const isPublic = inner === '/' || PUBLIC_PATHS.some((p) => inner === p || inner.startsWith(`${p}/`));
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!isPublic && (!token || tokenExpired(token))) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/login`;
      url.search = '';
      return NextResponse.redirect(url);
    }
  }
  return intl(request);
}

export const config = {
  // Skip API, Next internals, and files with an extension (images, fonts, …).
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
