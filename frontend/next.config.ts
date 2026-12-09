import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { enabledLocales } from '@pos/shared/config';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace packages ship TypeScript source.
  transpilePackages: ['@pos/shared'],
  // "/ur" → "/ur/login". Done here (before rendering) instead of redirect() inside a page.
  async redirects() {
    return [{ source: `/:locale(${enabledLocales.join('|')})`, destination: '/:locale/login', permanent: false }];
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
