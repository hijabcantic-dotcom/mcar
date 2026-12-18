'use client';

import { REFUND_EFFECTIVE_DATE, refundCopy } from '../../lib/refund-copy';
import type { Locale } from '../../lib/types';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';

export default function RefundScreen({
  initialLang, supportEmail, lineUrl,
}: {
  initialLang: Locale;
  supportEmail: string;
  lineUrl: string;
}) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = refundCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const mailto = 'mailto:' + encodeURIComponent(supportEmail).replace('%40', '@');

  return (
    <div className="mcar-site" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="pricing" />
      <main className="site-privacy site-legal">
        <h1>{copy.title}</h1>
        <time dateTime={REFUND_EFFECTIVE_DATE}>{copy.effective}</time>
        <p>{copy.intro}</p>
        {copy.sections.map(([title, body]) => {
          const [beforeEmail, afterEmail] = body.split('{supportEmail}');
          return (
            <section key={title}>
              <h2>{title}</h2>
              <p>
                {beforeEmail}
                {afterEmail !== undefined && <><a href={mailto}>{supportEmail}</a>{afterEmail}</>}
              </p>
            </section>
          );
        })}
        <div className="site-legal-links">
          <a href={`/terms${query}`}>{copy.links.terms}</a>
          <a href={`/privacy${query}`}>{copy.links.privacy}</a>
          <a href={`/pricing${query}`}>{copy.links.pricing}</a>
        </div>
      </main>
      <SiteFooter lang={lang} currentPath="/refund" supportEmail={supportEmail} lineUrl={lineUrl} />
    </div>
  );
}
