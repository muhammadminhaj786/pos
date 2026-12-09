import type { CSSProperties } from 'react';
import type { ThemeColors } from '@pos/shared/config';

/** primaryDark → --pos-primary-dark */
const toVar = (key: string) => `--pos-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Turns pos.config.ts → theme into CSS variables for <html style>. */
export const themeStyle = (theme: ThemeColors) =>
  Object.fromEntries(Object.entries(theme).map(([k, v]) => [toVar(k), v])) as CSSProperties;
