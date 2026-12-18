import { ArrowLeft, ArrowRight, ChevronDown, Globe } from 'lucide-react';
import type { ReactNode } from 'react';
import type { InlinePart, LongGuideBlock, ParsedLongGuide } from '../../lib/long-guide-markdown';
import { guidesHubCopy } from '../../lib/guides-data';
import type { LongGuideMeta } from '../../lib/long-guides-registry';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import LongGuideHeader from './long-guide-header';
import { guideLanguageNames, guideLanguageTags, guideLocales, localizedGuideHref } from './guides-paths';
import '../public.css';
import '../editorial.css';
import './guides.css';

function renderInline(parts: InlinePart[]): ReactNode[] {
  return parts.map((part, idx) => {
    if (part.type === 'bold') return <strong key={idx}>{part.text}</strong>;
    if (part.type === 'italic') return <em key={idx}>{part.text}</em>;
    if (part.type === 'code') return <code key={idx}>{part.text}</code>;
    if (part.type === 'link') {
      const isExternal = part.href.startsWith('http://') || part.href.startsWith('https://');
      return (
        <a
          key={idx}
          className="site-text-link"
          href={part.href}
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {part.label}
        </a>
      );
    }
    return <span key={idx}>{part.text}</span>;
  });
}

function renderBlock(block: LongGuideBlock, index: number, faqLabel: string): ReactNode {
  switch (block.type) {
    case 'h2':
      return <h2 key={index} id={block.id}>{block.text}</h2>;
    case 'h3':
      return <h3 key={index} id={block.id}>{block.text}</h3>;
    case 'paragraph':
      return <p key={index}>{renderInline(block.parts)}</p>;
    case 'blockquote':
      return <blockquote key={index} className="long-guide-blockquote">{renderInline(block.parts)}</blockquote>;
    case 'hr':
      return <hr key={index} className="long-guide-hr" />;
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag key={index}>
          {block.items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }
    case 'figure':
      return (
        <figure key={index} className="long-guide-figure">
          <img src={block.src} alt={block.alt} loading="lazy" decoding="async" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'faq':
      return (
        <section key={index} className="editorial-faq" aria-label={faqLabel}>
          {block.items.map((faq) => (
            <details key={faq.q}>
              <summary>
                <span>{faq.q}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{renderInline(faq.a)}</p>
            </details>
          ))}
        </section>
      );
    case 'table':
      return (
        <div key={index} className="guides-table-wrap" role="region" tabIndex={0}>
          <table className="guides-table long-guide-table">
            <thead>
              <tr>
                {block.headers.map((header, hIdx) => (
                  <th key={hIdx} scope="col">{renderInline(header)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) =>
                    cIdx === 0 ? (
                      <th key={cIdx} scope="row">{renderInline(cell)}</th>
                    ) : (
                      <td key={cIdx}>{renderInline(cell)}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

const articleCopy = {
  th: {
    tocTitle: 'สารบัญบทความ',
    ctaTitle: 'ลองใช้ MCar Lead กับเต็นท์รถของคุณฟรี 30 วัน',
    ctaBody: 'ไม่ต้องใช้บัตรเครดิต ไม่ต่ออายุอัตโนมัติ พร้อมใช้งานได้ทั้งไทย อังกฤษ และจีน หรือทดลองเล่นเดโมทันที',
    ctaPrimary: 'ขอทดลองใช้ฟรี 30 วัน',
    ctaSecondary: 'ลองเดโมแบบโต้ตอบ',
  },
  en: {
    tocTitle: 'In this guide',
    ctaTitle: 'Try MCar Lead on your own lot free for 30 days',
    ctaBody: 'No credit card required and no automatic charge. Available in Thai, English, and Chinese — or explore the live interactive demo first.',
    ctaPrimary: 'Start 30-day free pilot',
    ctaSecondary: 'Try interactive demo',
  },
  zh: {
    tocTitle: '本文目录',
    ctaTitle: '在你的车行免费试用 MCar Lead 30 天',
    ctaBody: '支持泰语、英语和中文，无需信用卡，到期不会自动续费。你也可以先体验互动演示。',
    ctaPrimary: '免费试用 30 天',
    ctaSecondary: '体验互动演示',
  },
};

export function LongGuideScreen({
  lang,
  guide,
  editions,
}: {
  lang: Locale;
  guide: ParsedLongGuide;
  editions?: LongGuideMeta['editions'];
}) {
  const { backToHub: backLabel, breadcrumb, faq } = guidesHubCopy[lang];
  const { tocTitle, ctaTitle, ctaBody, ctaPrimary, ctaSecondary } = articleCopy[lang];
  const tocItems = guide.blocks.filter((b): b is Extract<LongGuideBlock, { type: 'h2' }> => b.type === 'h2');

  return (
    <div className="mcar-site" lang={lang}>
      <LongGuideHeader articleLang={lang} editions={editions} />
      <main id="main" className="editorial-page guides-page">
        <article className="guides-detail">
          <header className="editorial-hero">
            <nav className="editorial-crumb" aria-label={breadcrumb}>
              <a className="site-text-link" href={localizedGuideHref('/guides', lang)}>
                <ArrowLeft size={15} aria-hidden="true" /> {backLabel}
              </a>
            </nav>
            <h1>{guide.title}</h1>
            <div className="long-guide-meta">
              {guide.byline && <p className="editorial-updated">{guide.byline}</p>}
              {guideLocales.map((locale) => {
                const slug = editions?.[locale];
                if (locale === lang || !slug) return null;
                return (
                  <a
                    key={locale}
                    className="long-guide-edition"
                    href={`/guides/${slug}`}
                    hrefLang={guideLanguageTags[locale]}
                    lang={guideLanguageTags[locale]}
                  >
                    <Globe size={14} aria-hidden="true" />
                    <span>{guideLanguageNames[locale]}</span>
                  </a>
                );
              })}
            </div>
          </header>

          <div className="editorial-body">
            <div className="guides-article">
              {guide.coverImage && (
                <figure className="long-guide-figure long-guide-cover">
                  <img src={guide.coverImage.src} alt={guide.coverImage.alt} decoding="async" />
                  {guide.coverImage.caption && <figcaption>{guide.coverImage.caption}</figcaption>}
                </figure>
              )}

              {tocItems.length > 2 && (
                <details className="long-guide-toc">
                  <summary>
                    <span>{tocTitle} ({tocItems.length})</span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </summary>
                  <ol>
                    {tocItems.map((item) => (
                      <li key={item.id}>
                        <a className="site-text-link" href={`#${item.id}`}>{item.text}</a>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              {guide.blocks.map((block, idx) => renderBlock(block, idx, faq))}
            </div>

            <section className="editorial-cta guides-cta">
              <h2>{ctaTitle}</h2>
              <p>{ctaBody}</p>
              <div className="long-guide-cta-actions">
                <a className="site-button" href={localizedGuideHref('/pilot', lang)}>
                  {ctaPrimary}
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a className="site-button-secondary" href={localizedGuideHref('/demo', lang)}>
                  {ctaSecondary}
                </a>
              </div>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter lang={lang} currentPath={`/guides/${guide.slug}`} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}
