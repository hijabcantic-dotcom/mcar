import { ArrowLeft, ArrowRight, ChevronDown, Globe } from 'lucide-react';
import type { ReactNode } from 'react';
import type { InlinePart, LongGuideBlock, ParsedLongGuide } from '../../lib/long-guide-markdown';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import LongGuideHeader from './long-guide-header';
import { localizedGuideHref } from './guides-paths';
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

function renderBlock(block: LongGuideBlock, index: number): ReactNode {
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

export type LongGuideEditionLink = {
  href: string;
  label: string;
};

export function LongGuideScreen({
  lang,
  guide,
  editionLink,
}: {
  lang: 'en' | 'th';
  guide: ParsedLongGuide;
  editionLink?: LongGuideEditionLink;
}) {
  const isThai = lang === 'th';
  const pairedLang = editionLink ? (isThai ? 'en' : 'th') : undefined;
  const backLabel = isThai ? 'กลับไปหน้ารวมคู่มือ' : 'All dealership guides';
  const tocTitle = isThai ? 'สารบัญบทความ' : 'In this guide';
  const ctaTitle = isThai
    ? 'ลองใช้ MCar Lead กับเต็นท์รถของคุณฟรี 30 วัน'
    : 'Try MCar Lead on your own lot free for 30 days';
  const ctaBody = isThai
    ? 'ไม่ต้องใช้บัตรเครดิต ไม่ต่ออายุอัตโนมัติ พร้อมใช้งานได้ทั้งไทย อังกฤษ และจีน หรือทดลองเล่นเดโมทันที'
    : 'No credit card required and no automatic charge. Available in Thai, English, and Chinese — or explore the live interactive demo first.';
  const ctaPrimary = isThai ? 'ขอทดลองใช้ฟรี 30 วัน' : 'Start 30-day free pilot';
  const ctaSecondary = isThai ? 'ลองเดโมแบบโต้ตอบ' : 'Try interactive demo';
  const tocItems = guide.blocks.filter((b): b is Extract<LongGuideBlock, { type: 'h2' }> => b.type === 'h2');

  return (
    <div className="mcar-site" lang={lang}>
      <LongGuideHeader articleLang={lang} pairedHref={editionLink?.href} pairedLang={pairedLang} />
      <main id="main" className="editorial-page guides-page">
        <article className="guides-detail">
          <header className="editorial-hero">
            <nav className="editorial-crumb" aria-label={isThai ? 'เส้นทางนำทาง' : 'Breadcrumb'}>
              <a className="site-text-link" href={localizedGuideHref('/guides', lang)}>
                <ArrowLeft size={15} aria-hidden="true" /> {backLabel}
              </a>
            </nav>
            <h1>{guide.title}</h1>
            <div className="long-guide-meta">
              {guide.byline && <p className="editorial-updated">{guide.byline}</p>}
              {editionLink && (
                <a className="long-guide-edition" href={editionLink.href}>
                  <Globe size={14} aria-hidden="true" />
                  <span>{editionLink.label}</span>
                </a>
              )}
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

              {guide.blocks.map((block, idx) => renderBlock(block, idx))}

              {guide.faqs.length > 0 && (
                <section className="editorial-faq" aria-label={isThai ? 'คำถามที่พบบ่อย' : 'Frequently asked questions'}>
                  {guide.faqs.map((faq) => (
                    <details key={faq.q}>
                      <summary>
                        <span>{faq.q}</span>
                        <ChevronDown size={18} aria-hidden="true" />
                      </summary>
                      <p>{renderInline(faq.a)}</p>
                    </details>
                  ))}
                </section>
              )}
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
