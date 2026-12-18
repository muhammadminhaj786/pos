'use client';

import { useTranslations } from 'next-intl';
import { ApiError } from './api-client';
import type en from '../../messages/en.json';

type ErrorCode = keyof (typeof en)['errors'];

/**
 * Turns an API error into a sentence for staff, in the screen language.
 * Known codes have their own text (messages → errors). Other 400s show the server's message
 * (it names the item, e.g. "Chicken Biryani is not available"). Anything else = connection problem.
 */
export function useErrorText() {
  const t = useTranslations('errors');
  const common = useTranslations('common');
  return (e: unknown): string => {
    if (!(e instanceof ApiError)) return common('serverDown');
    if (t.has(e.code as ErrorCode)) return t(e.code as ErrorCode);
    if (e.status >= 400 && e.status < 500) return e.message;
    return common('serverDown');
  };
}
