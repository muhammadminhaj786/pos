import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Noto_Nastaliq_Urdu, Noto_Sans } from 'next/font/google';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { LOCALE_META } from '@pos/shared/i18n';
import { routing } from '@/i18n/routing';
import '../globals.css';

// adjustFontFallback off: its Arial fallback contains Arabic glyphs and would steal Urdu text from Nastaliq.
const latin = Noto_Sans({ subsets: ['latin'], variable: '--font-latin', weight: ['400', '600', '800'], adjustFontFallback: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ['arabic'], variable: '--font-nastaliq', weight: ['400', '700'] });

export const metadata: Metadata = { title: 'POS', description: 'Restaurant point of sale' };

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
      className={`${latin.variable} ${nastaliq.variable} h-full antialiased`}
    >
      {/* Browser extensions (e.g. ColorZilla adds cz-shortcut-listen) edit <body> before React loads. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
