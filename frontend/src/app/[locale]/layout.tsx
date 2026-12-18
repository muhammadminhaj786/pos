import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Noto_Nastaliq_Urdu, Noto_Sans } from 'next/font/google';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { LOCALE_META } from '@pos/shared/i18n';
import { posConfig, restaurantName } from '@pos/shared/config';
import { OfflineSupport } from '@/components/layout/offline-support';
import { DirectionProvider } from '@/components/ui/direction';
import { routing } from '@/i18n/routing';
import { themeStyle } from '@/lib/theme';
import '../globals.css';

// adjustFontFallback off: its Arial fallback contains Arabic glyphs and would steal Urdu text from Nastaliq.
const latin = Noto_Sans({ subsets: ['latin'], variable: '--font-latin', weight: ['400', '600', '800'], adjustFontFallback: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ['arabic'], variable: '--font-nastaliq', weight: ['400', '700'] });

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const name = hasLocale(routing.locales, locale) ? restaurantName(locale) : posConfig.restaurant.name.en;
  return {
    title: { default: name, template: `%s · ${name}` },
    icons: posConfig.restaurant.logo ? { icon: posConfig.restaurant.logo } : undefined,
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const meta = LOCALE_META[locale];
  return (
    <html
      lang={locale}
      dir={meta.dir}
      data-script={meta.script}
      // Brand colours from pos.config.ts → theme
      style={themeStyle(posConfig.theme)}
      className={`${latin.variable} ${nastaliq.variable} h-full antialiased`}
    >
      {/* Browser extensions (e.g. ColorZilla adds cz-shortcut-listen) edit <body> before React loads. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        {/* Radix/shadcn parts (dialogs, tabs, scroll areas) read direction from here, not from <html dir>. */}
        <DirectionProvider dir={meta.dir}>
          <NextIntlClientProvider>
            <OfflineSupport />
            {children}
          </NextIntlClientProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
