import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { ENABLED_LOCALES } from '@pos/shared/i18n';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace packages ship TypeScript source.
  transpilePackages: ['@pos/shared'],
  // "/ur" → "/ur/login". Done here (before rendering) instead of redirect() inside a page.
  async redirects() {
    return [{ source: `/:locale(${ENABLED_LOCALES.join('|')})`, destination: '/:locale/login', permanent: false }];
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default withNextIntl(nextConfig);
