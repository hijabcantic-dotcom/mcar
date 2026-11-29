import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import { headers } from 'next/headers';
import { SITE_ORIGIN, THAI_HOME_DESCRIPTION, THAI_HOME_TITLE, resolveLang } from '../lib/seo';
import './globals.css';

const notoSansThai = Noto_Sans_Thai({
  weight: ['400', '500', '600', '700'],
  subsets: ['thai', 'latin'],
  display: 'swap',
  variable: '--font-thai',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: THAI_HOME_TITLE, template: '%s · MCar Lead' },
  description: THAI_HOME_DESCRIPTION,
  icons: { icon: '/favicon.svg' },
  openGraph: { siteName: 'MCar Lead', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = resolveLang((await headers()).get('x-mcar-lang'));

  return (
    <html lang={lang === 'zh' ? 'zh-CN' : lang} className={notoSansThai.variable}>
      <body>{children}</body>
    </html>
  );
}
