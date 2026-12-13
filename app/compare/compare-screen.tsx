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

function formatBrandNoBreak(text: string) {
  return text.replaceAll('MCar Lead', 'MCar\u00A0Lead');
}

function CompareCta({ lang }: { lang: Locale }) {
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <section className="editorial-cta compare-cta">
      <h2>{formatBrandNoBreak(copy.ctaTitle)}</h2>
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
          <h1>{formatBrandNoBreak(copy.h1)}</h1>
          <p className="editorial-intro">{copy.intro}</p>
        </header>

        <div className="editorial-body">
          <figure className="compare-showcase">
            <img src="/images/visuals/showroom-glass.jpg" alt="" width={1440} height={810} decoding="async" />
          </figure>
          <section className="editorial-grid" aria-label={copy.eyebrow}>
            {compareEntries.map((entry) => (
              <a key={entry.slug} className="editorial-card" href={`/compare/${entry.slug}${query}`}>
                <span className="editorial-tag">{entry.competitorName[lang]}</span>
                <h2>{formatBrandNoBreak(entry.h1[lang])}</h2>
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
            <h1>{formatBrandNoBreak(entry.h1[lang])}</h1>
            <p className="compare-tldr">{entry.tldr[lang]}</p>
            <p className="editorial-updated">{copy.asOfLabel}: <time dateTime={entry.updatedAt}>{entry.updatedAt}</time></p>
          </header>

          <div className="editorial-body">
            <figure className="compare-showcase compare-showcase-detail">
              <img src="/images/visuals/showroom-glass.jpg" alt="" width={1440} height={810} decoding="async" />
            </figure>
            <div className="compare-table-wrap" role="region" aria-label={entry.h1[lang]} tabIndex={0}>
              <table className="compare-table" role="table">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">{copy.tableFeature}</th>
                    <th scope="col" role="columnheader">{copy.tableMcar}</th>
                    <th scope="col" role="columnheader">{entry.competitorName[lang]}</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {entry.rows.map((row) => (
                    <tr key={row.dimension.en} role="row">
                      <th scope="row" role="rowheader">{row.dimension[lang]}</th>
                      <td role="cell" data-label={copy.tableMcar}>{row.mcarLead[lang]}</td>
                      <td role="cell" data-label={entry.competitorName[lang]}>{row.alternative[lang]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <section className="compare-fit-grid">
              <div className="compare-fit-box compare-fit-mcar">
                <h2>{formatBrandNoBreak(copy.bestForMcar)}</h2>
                <ul>
                  {entry.chooseMcar[lang].map((point) => <li key={point}>{point}</li>)}
                </ul>
              </div>
              <div className="compare-fit-box">
                <h2>{formatBrandNoBreak(copy.bestForAlt)}</h2>
                <ul>
                  {entry.chooseAlternative[lang].map((point) => <li key={point}>{point}</li>)}
                </ul>
              </div>
            </section>

            <section className="compare-section">
              <h2>{formatBrandNoBreak(copy.migrationTitle)}</h2>
              <p>{entry.migrationNote[lang]}</p>
            </section>

            <section className="compare-section">
              <h2>{formatBrandNoBreak(copy.faqTitle)}</h2>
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
              <h2>{formatBrandNoBreak(copy.relatedTitle)}</h2>
              <div className="editorial-grid compare-related-grid">
                {others.map((item) => (
                  <a key={item.slug} className="editorial-card" href={`/compare/${item.slug}${query}`}>
                    <h3>{formatBrandNoBreak(`${item.competitorName[lang]} vs MCar Lead`)}</h3>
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
