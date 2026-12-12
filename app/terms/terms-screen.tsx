'use client';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import { termsCopy } from '../../lib/terms-copy';
import type { Locale } from '../../lib/types';
import '../public.css';

export default function TermsScreen({
  initialLang,
  supportEmail,
  lineUrl,
}: {
  initialLang: Locale;
  supportEmail: string;
  lineUrl: string;
}) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = termsCopy[lang];
  const withEmail = (text: string) => text.replaceAll('{supportEmail}', () => supportEmail);
  const mailto = 'mailto:' + encodeURIComponent(supportEmail).replace('%40', '@');

  return (
    <div className="mcar-site" lang={lang}>
      <SiteHeader lang={lang} onChange={change} compact />
      <main className="site-privacy">
        <h1>{copy.title}</h1>
        <p>{copy.updated}</p>
        <p>{withEmail(copy.intro)}</p>
        {copy.sections.map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{withEmail(body)}</p>
          </section>
        ))}
        <p>
          <a href={mailto}>{copy.contact}</a>
          {lineUrl && (
            <>
              {' · '}
              <a href={lineUrl} target="_blank" rel="noopener noreferrer">
                LINE
              </a>
            </>
          )}
          {' · '}
          <a href={'/privacy?lang=' + lang}>{copy.privacyLink}</a>
        </p>
      </main>
      <SiteFooter lang={lang} currentPath="/terms" />
    </div>
  );
}
