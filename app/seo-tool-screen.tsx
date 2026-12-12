'use client';

import { useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, Copy } from 'lucide-react';
import QuickInquiryWidget from './quick-inquiry-widget';
import Brand from './brand';
import SiteFooter from './site-footer';
import { Language } from './site-shared';
import type { ToolGuideStrip } from '../lib/tool-guide-copy';
import type { Locale } from '../lib/types';
import './public.css';
import './calculator.css';

type ToolCopy = {
  navLabel: string;
  eyebrow: string;
  title: string;
  intro: string;
  ctaTitle: string;
  ctaBody: string;
  ctaPrimary: string;
  ctaNote: string;
  faqTitle: string;
  faqQ: readonly string[];
  faqA: readonly string[];
  home: string;
  guide: string;
  pilot: string;
  privacy: string;
  terms: string;
};

export function SeoToolGuideNote({ id, lang, strip }: { id: string; lang: Locale; strip: ToolGuideStrip }) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  return (
    <section className="seo-tool-guide-note" aria-labelledby={`${id}-guide-note`}>
      <h2 id={`${id}-guide-note`}>{strip.heading}</h2>
      <p>{strip.summary}</p>
      <div className="seo-tool-guide-links">
        <a className="site-text-link" href={strip.guideHref + query}>
          {strip.guideLabel}<ArrowRight size={14} aria-hidden="true" />
        </a>
        {strip.compareHref && strip.compareLabel && (
          <a className="site-text-link" href={strip.compareHref + query}>
            {strip.compareLabel}<ArrowRight size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}

export function SeoToolScreen({ id, lang, onLanguageChange, copy, utmSource, currentPath, afterWorkspace, guideStrip, children }: {
  id: string;
  lang: Locale;
  onLanguageChange: (lang: Locale) => void;
  copy: ToolCopy;
  utmSource: string;
  currentPath?: string;
  afterWorkspace?: ReactNode;
  guideStrip?: ToolGuideStrip;
  children: ReactNode;
}) {
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const pilotUrl = `/pilot?utm_source=${utmSource}&utm_medium=tool&utm_campaign=organic_seo`
    + (lang === 'th' ? '' : `&lang=${lang}`);

  return (
    <div className={`mcar-site calculator ${id}`} lang={lang}>
      <a className="site-skip" href={`#${id}-main`}>{copy.navLabel}</a>
      <header className="site-nav">
        <div className="site-nav-inner calculator-header">
          <a href={`/${query}`} aria-label="MCar Lead"><Brand /></a>
          <nav className="site-nav-actions calculator-nav" aria-label={copy.navLabel}>
            <a href={`/${query}`}>{copy.home}</a>
            <Language lang={lang} onChange={onLanguageChange} />
            <a className="site-nav-login" href={pilotUrl}>{copy.pilot}</a>
          </nav>
        </div>
      </header>
      <main id={`${id}-main`} className="calculator-shell">
        <header className="calculator-intro">
          <p className="site-eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
        </header>
        <div className="calculator-workspace">{children}</div>
        {afterWorkspace}
        {guideStrip && <SeoToolGuideNote id={id} lang={lang} strip={guideStrip} />}
        <section className="calculator-trial seo-tool-cta" aria-labelledby={`${id}-cta`}>
          <div className="seo-tool-cta-copy">
            <h2 id={`${id}-cta`}>{copy.ctaTitle}</h2>
            <p>{copy.ctaBody}</p>
            <a className="site-button" href={pilotUrl}>{copy.ctaPrimary}<ArrowRight size={18} aria-hidden="true" /></a>
            <p>{copy.ctaNote}</p>
          </div>
          <img className="seo-tool-cta-image" src="/images/visuals/ev-finance-glass.jpg" alt=""
            width={1440} height={810} decoding="async" loading="lazy" />
        </section>
        <section className="calculator-faq" aria-labelledby={`${id}-faq`}>
          <h2 id={`${id}-faq`}>{copy.faqTitle}</h2>
          <div>
            {copy.faqQ.map((question, index) => (
              <details key={question} name={`${id}-faq-group`}>
                <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{copy.faqA[index]}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} currentPath={currentPath ?? `/${id}`} pilotUrl={pilotUrl} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}

export function SeoToolCopyAction({ text, label, success, children }: {
  text: string;
  label: string;
  success: string;
  children?: ReactNode;
}) {
  const [attempt, setAttempt] = useState<{ text: string; copied: boolean } | null>(null);
  const currentAttempt = attempt?.text === text ? attempt : null;

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setAttempt({ text, copied: true });
    } catch {
      setAttempt({ text, copied: false });
    }
  }

  return (
    <div className="seo-tool-copy">
      <div className="seo-tool-actions">
        <button className="site-button" type="button" onClick={copyText}>
          <Copy size={17} aria-hidden="true" />{label}
        </button>
        {children}
      </div>
      <p className="seo-tool-copy-status" role="status">{currentAttempt?.copied && success}</p>
      {currentAttempt && !currentAttempt.copied && (
        <textarea
          aria-label={label}
          readOnly
          rows={6}
          value={text}
          ref={(node) => {
            node?.focus();
            node?.select();
          }}
        />
      )}
    </div>
  );
}
