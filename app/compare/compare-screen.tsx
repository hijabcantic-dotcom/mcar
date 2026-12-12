'use client';

import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { compareEntries, compareHubCopy, type CompareEntry } from '../../lib/compare-data';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import { SiteHeader, useSiteLanguage } from '../site-shared';
import '../public.css';
import '../editorial.css';
import './compare.css';

const showcaseLabel = {
  th: 'MCar Lead · 3 ภาษา · แยกสิทธิ์เซลส์',
  en: 'MCar Lead · Trilingual · Rep Isolation',
  zh: 'MCar Lead · 三语展厅 · 线索权限隔离',
};

function CompareCta({ lang }: { lang: Locale }) {
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <section className="editorial-cta compare-cta">
      <h2>{copy.ctaTitle}</h2>
      <p>{copy.ctaBody}</p>
      <div className="editorial-cta-actions">
        <a className="site-button" href={`/pilot${query}#preview`}>
          {copy.ctaPrimary}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
        <a className="site-text-link" href={`/loan-calculator${query}`}>
          {copy.ctaSecondary}
        </a>
      </div>
    </section>
  );
}

export function CompareHubScreen({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;

  return (
    <div className="mcar-site" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="compare" />
      <main id="main" className="editorial-page compare-page">
        <header className="editorial-hero editorial-hero-centered">
          <p className="site-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.h1}</h1>
          <p className="editorial-intro">{copy.intro}</p>
        </header>

        <div className="editorial-body">
          <figure className="compare-showcase">
            <img src="/images/visuals/showroom-glass.jpg" alt="" width={1440} height={810} decoding="async" />
            <figcaption>{showcaseLabel[lang]}</figcaption>
          </figure>
          <section className="editorial-grid" aria-label={copy.eyebrow}>
            {compareEntries.map((entry) => (
              <a key={entry.slug} className="editorial-card" href={`/compare/${entry.slug}${query}`}>
                <span className="editorial-tag">{entry.competitorName[lang]}</span>
                <h2>{entry.h1[lang]}</h2>
                <p>{entry.cardSummary[lang]}</p>
                <span className="editorial-card-cta">{copy.cardCta} <span aria-hidden="true">→</span></span>
              </a>
            ))}
          </section>

          <CompareCta lang={lang} />
        </div>
      </main>
      <SiteFooter lang={lang} currentPath="/compare" />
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
    <div className="mcar-site" lang={lang}>
      <SiteHeader lang={lang} onChange={change} contentNav="compare" />
      <main id="main" className="editorial-page compare-page">
        <article>
          <header className="editorial-hero">
            <nav className="editorial-crumb" aria-label="Breadcrumb">
              <a className="site-text-link" href={`/compare${query}`}>
                <ArrowLeft size={15} aria-hidden="true" /> {copy.backToHub}
              </a>
            </nav>
            <p className="site-eyebrow">{entry.eyebrow[lang]}</p>
            <h1>{entry.h1[lang]}</h1>
            <p className="compare-tldr">{entry.tldr[lang]}</p>
            <p className="editorial-updated">{copy.asOfLabel}: <time dateTime={entry.updatedAt}>{entry.updatedAt}</time></p>
          </header>

          <div className="editorial-body">
            <figure className="compare-showcase compare-showcase-detail">
              <img src="/images/visuals/showroom-glass.jpg" alt="" width={1440} height={810} decoding="async" />
            </figure>
            <div className="compare-table-wrap" role="region" aria-label={entry.h1[lang]} tabIndex={0}>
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
              <div className="compare-fit-box compare-fit-mcar">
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
              <div className="editorial-faq compare-faq">
                {entry.faqs.map((faq) => (
                  <details key={faq.q.en}>
                    <summary>{faq.q[lang]}<ChevronDown size={18} aria-hidden="true" /></summary>
                    <p>{faq.a[lang]}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="compare-section">
              <h2>{copy.relatedTitle}</h2>
              <div className="editorial-grid compare-related-grid">
                {others.map((item) => (
                  <a key={item.slug} className="editorial-card" href={`/compare/${item.slug}${query}`}>
                    <h3>{item.competitorName[lang]} vs MCar Lead</h3>
                    <span className="editorial-card-cta">{copy.cardCta} <span aria-hidden="true">→</span></span>
                  </a>
                ))}
              </div>
            </section>

            <CompareCta lang={lang} />
          </div>
        </article>
      </main>
      <SiteFooter lang={lang} currentPath={`/compare/${entry.slug}`} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
