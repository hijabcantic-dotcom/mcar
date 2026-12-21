import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import { headers } from 'next/headers';
import Script from 'next/script';
import { SITE_ORIGIN, THAI_HOME_DESCRIPTION, THAI_HOME_TITLE, resolveLang } from '../lib/seo';
import { getPublicSiteConfig } from '../lib/site-config';
import { SocialUrlProvider } from './social-links';
import './globals.css';

const notoSansThai = Noto_Sans_Thai({
  weight: ['400', '500', '600', '700'],
  subsets: ['thai', 'latin'],
  display: 'swap',
  variable: '--font-thai',
});

export function generateMetadata(): Metadata {
  const { gscVerification } = getPublicSiteConfig();
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: { default: THAI_HOME_TITLE, template: '%s · MCar Lead' },
    description: THAI_HOME_DESCRIPTION,
    icons: {
      icon: [
        { url: '/favicon.svg', type: 'image/svg+xml' },
        { url: '/favicon.ico', sizes: '48x48' },
      ],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    openGraph: { siteName: 'MCar Lead', type: 'website' },
    twitter: { card: 'summary_large_image' },
    ...(gscVerification ? { verification: { google: gscVerification } } : {}),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = resolveLang((await headers()).get('x-mcar-lang'));
  const { gaId, gtmId, metaPixelId, lineTagId, lineUrl, facebookUrl } = getPublicSiteConfig();

  return (
    <html lang={lang === 'zh' ? 'zh-CN' : lang} className={notoSansThai.variable}>
      <body>
        <SocialUrlProvider lineUrl={lineUrl} facebookUrl={facebookUrl}>
          {children}
        </SocialUrlProvider>
        {gtmId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`} strategy="afterInteractive" />
            <Script id="mcar-gtm" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
            `}</Script>
          </>
        )}
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="mcar-ga4" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              window.gtag = function () { window.dataLayer.push(arguments); };
              window.gtag('js', new Date());
              window.gtag('config', '${gaId}');
            `}</Script>
          </>
        )}
        {metaPixelId && (
          <Script id="mcar-meta-pixel" strategy="afterInteractive">{`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
            n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
            document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `}</Script>
        )}
        {lineTagId && (
          <Script id="mcar-line-tag" strategy="afterInteractive">{`
            (function(g,d,o){
              g._ltq=g._ltq||[];g._lt=g._lt||function(){g._ltq.push(arguments)};
              var h=location.protocol==='https:'?'https://d.line-scdn.net':'http://d.line-cdn.net';
              var s=d.createElement('script');s.async=1;s.src=o||h+'/n/line_tag/public/release/v1/lt.js';
              var t=d.getElementsByTagName('script')[0];t.parentNode.insertBefore(s,t);
            })(window, document);
            window.__mcarLineTagId = '${lineTagId}';
            _lt('init', { customerType: 'lap', tagId: '${lineTagId}' });
            _lt('send', 'pv', ['${lineTagId}']);
          `}</Script>
        )}
      </body>
    </html>
  );
}
