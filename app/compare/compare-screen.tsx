'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { compareEntries, compareHubCopy, type CompareEntry } from '../../lib/compare-data';
import { loanCalculatorCopy } from '../../lib/loan-calculator-copy';
import { siteCopy } from '../../lib/site-copy';
import type { Locale } from '../../lib/types';
import Brand from '../brand';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SeoToolLinks from '../seo-tool-links';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import './compare.css';

function CompareFooter({ lang }: { lang: Locale }) {
  const c = siteCopy[lang];
  const labels = loanCalculatorCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <footer className="site-footer">
      <div>
        <Brand />
        <p>{c.footer}</p>
        <div className="site-footer-links">
          <a href={`/${query}`}>{labels.home}</a>
          <a href={`/pilot${query}`}>{labels.pilot}</a>
          <a href={`/guide${query}`}>{labels.guide}</a>
          <SeoToolLinks lang={lang} currentPath="/compare" />
          <a href={`/privacy${query}`}>{labels.privacy}</a>
          <a href={`/terms${query}`}>{labels.terms}</a>
        </div>
      </div>
    </footer>
  );
}

export function CompareHubScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;

  return (
    <div className="mcar-site">
      <SiteHeader lang={lang} onChange={change} compact />
      <main id="main" className="compare-page">
        <header className="compare-hero">
          <p className="site-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.h1}</h1>
          <p>{copy.intro}</p>
        </header>

        <section className="compare-grid" aria-label={copy.eyebrow}>
          {compareEntries.map((entry) => (
            <a key={entry.slug} className="compare-card" href={`/compare/${entry.slug}${query}`}>
              <h2>{entry.h1[lang]}</h2>
              <p>{entry.tldr[lang]}</p>
              <span className="compare-card-cta">{copy.cardCta} →</span>
            </a>
          ))}
        </section>

        <section className="compare-cta">
          <h2>{copy.ctaTitle}</h2>
          <p>{copy.ctaBody}</p>
          <div className="compare-cta-actions">
            <a className="site-button" href={`/pilot${query}#preview`}>
              {copy.ctaPrimary}
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a className="site-text-link" href={`/loan-calculator${query}`}>
              {copy.ctaSecondary}
            </a>
          </div>
        </section>
      </main>
      <CompareFooter lang={lang} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}

export function CompareDetailScreen({ initialLang, entry }: { initialLang: Locale; entry: CompareEntry }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const others = compareEntries.filter((item) => item.slug !== entry.slug);

  return (
    <div className="mcar-site">
      <SiteHeader lang={lang} onChange={change} compact />
      <main id="main" className="compare-page">
        <nav className="compare-crumb" aria-label="Breadcrumb">
          <a className="site-text-link" href={`/compare${query}`}>
            <ArrowLeft size={15} aria-hidden="true" /> {copy.backToHub}
          </a>
        </nav>

        <article>
          <header className="compare-hero">
            <p className="site-eyebrow">{entry.eyebrow[lang]}</p>
            <h1>{entry.h1[lang]}</h1>
            <p className="compare-tldr">{entry.tldr[lang]}</p>
            <p className="compare-updated">{copy.asOfLabel}: {entry.updatedAt}</p>
          </header>

          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">{copy.tableFeature}</th>
                  <th scope="col">{copy.tableMcar}</th>
                  <th scope="col">{entry.competitorName[lang]}</th>
                </tr>
              </thead>
              <tbody>
                {entry.rows.map((row) => (
                  <tr key={row.dimension.en}>
                    <th scope="row">{row.dimension[lang]}</th>
                    <td>{row.mcarLead[lang]}</td>
                    <td>{row.alternative[lang]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="compare-fit-grid">
            <div className="compare-fit-box">
              <h2>{copy.bestForMcar}</h2>
              <ul>
                {entry.chooseMcar[lang].map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
            <div className="compare-fit-box">
              <h2>{copy.bestForAlt}</h2>
              <ul>
                {entry.chooseAlternative[lang].map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
          </section>

          <section className="compare-section">
            <h2>{copy.migrationTitle}</h2>
            <p>{entry.migrationNote[lang]}</p>
          </section>

          <section className="compare-section">
            <h2>{copy.faqTitle}</h2>
            <div className="compare-faq">
              {entry.faqs.map((faq) => (
                <details key={faq.q.en} open>
                  <summary>{faq.q[lang]}</summary>
                  <p>{faq.a[lang]}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="compare-section">
            <h2>{copy.relatedTitle}</h2>
            <div className="compare-grid">
              {others.map((item) => (
                <a key={item.slug} className="compare-card" href={`/compare/${item.slug}${query}`}>
                  <h2>{item.competitorName[lang]} vs MCar Lead</h2>
                  <span className="compare-card-cta">{copy.cardCta} →</span>
                </a>
              ))}
            </div>
          </section>

          <section className="compare-cta">
            <h2>{copy.ctaTitle}</h2>
            <p>{copy.ctaBody}</p>
            <div className="compare-cta-actions">
              <a className="site-button" href={`/pilot${query}#preview`}>
                {copy.ctaPrimary}
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a className="site-text-link" href={`/loan-calculator${query}`}>
                {copy.ctaSecondary}
              </a>
            </div>
          </section>
        </article>
      </main>
      <CompareFooter lang={lang} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
