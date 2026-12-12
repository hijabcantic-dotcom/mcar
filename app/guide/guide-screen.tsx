'use client';

import { guideCopy } from '../../lib/guide-copy';
import type { Locale } from '../../lib/types';
import ReferralCard from '../referral-card';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import './guide.css';

export default function GuideScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = guideCopy[lang];

  return (
    <div className="mcar-site" lang={lang}>
      <SiteHeader lang={lang} onChange={change} compact />
      <main className="guide-main">
        <header className="guide-intro">
          <p className="site-eyebrow">MCar Lead</p>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
          <a className="site-button" href={`/login?lang=${lang}`}>{copy.open}</a>
        </header>
        <nav className="guide-nav" aria-label={copy.title}>
          {copy.sections.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
        </nav>
        {copy.sections.map(({ id, title, steps }) => (
          <section className="guide-section" id={id} key={id} aria-labelledby={`heading-${id}`}>
            <h2 id={`heading-${id}`}>{title}</h2>
            <ol>
              {steps.map(([heading, body]) => (
                <li key={heading}>
                  <h3>{heading}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
        <ReferralCard lang={lang} />
      </main>
      <SiteFooter lang={lang} currentPath="/guide"
        printAction={<button type="button" onClick={() => window.print()}>{copy.print}</button>} />
    </div>
  );
}
