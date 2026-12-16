import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  getGuideEntry, guideEntries, guidesHubCopy,
  type GuideBlock, type GuideEntry,
} from '../../lib/guides-data';
import type { Locale } from '../../lib/types';
import QuickInquiryWidget from '../quick-inquiry-widget';
import SiteFooter from '../site-footer';
import GuidesHeader from './guides-header';
import { localizedGuideHref } from './guides-paths';
import '../public.css';
import '../editorial.css';
import './guides.css';

function GuidesLayout({ lang, currentPath, children }: { lang: Locale; currentPath: string; children: ReactNode }) {
  return (
    <div className="mcar-site" lang={lang}>
      <GuidesHeader initialLang={lang} />
      <main id="main" className="editorial-page guides-page">
        {children}
      </main>
      <SiteFooter lang={lang} currentPath={currentPath} />
      <QuickInquiryWidget lang={lang} />
    </div>
  );
}

function GuidesCta({ lang }: { lang: Locale }) {
  const copy = guidesHubCopy[lang];
  return (
    <section className="editorial-cta guides-cta">
      <h2>{copy.ctaTitle}</h2>
      <p>{copy.ctaBody}</p>
      <a className="site-button" href={localizedGuideHref('/pilot#preview', lang)}>
        {copy.ctaLabel}
        <ArrowRight size={17} aria-hidden="true" />
      </a>
    </section>
  );
}

const featuredLongGuides = [
  {
    href: '/guides/thai-used-car-crm-tent-rot',
    coverImage: '/images/guides/thai-used-car-crm-tent-rot/thai-hero-benz-certified.jpg',
    tag: { th: 'ฉบับเต็ม · 2569', en: 'Thai Deep-Dive', zh: '泰语长文深度评测' },
    title: {
      th: 'ระบบ CRM เต็นท์รถ: เลือกตัวไหนดี ราคาเท่าไหร่ (2569)',
      en: 'ระบบ CRM เต็นท์รถ: Thai Used-Car CRM & Cost Guide (2569)',
      zh: 'ระบบ CRM เต็นท์รถ：泰国车行 CRM 选型与真实成本（2569）',
    },
    summary: {
      th: 'เทียบ MCar Lead, BossCarSoft, TENTCAR และ LINE+Excel พร้อมราคาเป็นบาท ค่า LINE OA ปี 2569 และเช็กลิสต์ก่อนเซ็นสัญญา',
      en: 'Thai-language buyer guide comparing MCar Lead, BossCarSoft, TENTCAR, and LINE OA 2569 costs in THB.',
      zh: '泰语深度选型指南：对比 MCar Lead、BossCarSoft、TENTCAR 与 LINE OA 2569 年真实泰铢成本。',
    },
  },
  {
    href: '/guides/used-car-dealer-crm',
    coverImage: '/images/guides/used-car-dealer-crm/thai-showroom-benzbkk.jpg',
    tag: { th: 'English Guide · 2026', en: '2026 Buyer Guide', zh: '英文深度评测 · 2026' },
    title: {
      th: 'Used Car Dealer CRM: What It Costs and Which One Fits Your Lot (2026)',
      en: 'Used Car Dealer CRM: What It Costs and Which One Fits Your Lot (2026)',
      zh: 'Used Car Dealer CRM: 2026 成本拆解与泰国车行适配评测',
    },
    summary: {
      th: 'เปรียบเทียบค่าใช้จ่ายจริง 8 เครื่องมือ CRM เต็นท์รถ ทั้ง MCar Lead (฿1,490/เดือน), BossCarSoft และระบบต่างประเทศ',
      en: 'Honest 2026 cost & fit comparison across MCar Lead (฿1,490/mo), Thai DMS tools, and 7 global dealer CRMs.',
      zh: '拆解 MCar Lead（฿1,490/月）、泰国本地工具与 7 款海外车行 CRM 的首年真实成本与适用性。',
    },
  },
] as const;

export function GuidesHubScreen({ initialLang: lang }: { initialLang: Locale }) {
  const copy = guidesHubCopy[lang];
  return (
    <GuidesLayout lang={lang} currentPath="/guides">
      <header className="editorial-hero editorial-hero-centered">
        <h1>{copy.title}</h1>
        <p className="editorial-intro">{copy.description}</p>
      </header>

      <div className="editorial-body">
        <section className="editorial-grid" aria-label={copy.eyebrow}>
          {featuredLongGuides.map((item) => (
            <article key={item.href}>
              <a className="editorial-card guides-card" href={item.href}>
                <div className="guides-card-media">
                  <img src={item.coverImage} alt="" width={1440} height={810} decoding="async" loading="lazy" />
                  <span className="editorial-tag">{item.tag[lang]}</span>
                </div>
                <div className="guides-card-copy">
                  <h2>{item.title[lang]}</h2>
                  <p>{item.summary[lang]}</p>
                  <span className="editorial-card-cta">{copy.readGuide} <span aria-hidden="true">→</span></span>
                </div>
              </a>
            </article>
          ))}
          {guideEntries.map((entry) => (
            <article key={entry.slug}>
              <a className="editorial-card guides-card" href={localizedGuideHref(`/guides/${entry.slug}`, lang)}>
                <div className="guides-card-media">
                  <img src={entry.coverImage} alt="" width={1440} height={810} decoding="async" loading="lazy" />
                  <span className="editorial-tag">{entry.category[lang]}</span>
                </div>
                <div className="guides-card-copy">
                  <h2>{entry.title[lang]}</h2>
                  <p>{entry.cardSummary[lang]}</p>
                  <span className="editorial-card-cta">{copy.readGuide} <span aria-hidden="true">→</span></span>
                </div>
              </a>
            </article>
          ))}
        </section>
        <GuidesCta lang={lang} />
      </div>
    </GuidesLayout>
  );
}

function GuideBlockContent({ block, lang, id }: { block: GuideBlock; lang: Locale; id: string }) {
  if (block.type === 'paragraph') return <p>{block.text[lang]}</p>;
  if (block.type !== 'table') {
    const List = block.type === 'steps' ? 'ol' : 'ul';
    return (
      <>
        {block.heading && <h3>{block.heading[lang]}</h3>}
        <List>{block.items.map((item) => <li key={item.en}>{item[lang]}</li>)}</List>
      </>
    );
  }

  const numbers = new Intl.NumberFormat(lang);
  return (
    <div className="guides-table-wrap" role="region" aria-labelledby={id} tabIndex={0}>
      <table className="guides-table">
        <caption id={id}>{block.caption[lang]}</caption>
        <thead>
          <tr>
            {block.columns.map((column) => <th key={column.en} scope="col">{column[lang]}</th>)}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, columnIndex) => {
                const content = typeof cell === 'number' ? numbers.format(cell)
                  : typeof cell === 'string' ? cell
                  : 'href' in cell ? <a className="site-text-link" href={localizedGuideHref(cell.href, lang)}>{cell.label[lang]}</a>
                  : cell[lang];
                return columnIndex === 0
                  ? <th key={columnIndex} scope="row">{content}</th>
                  : <td key={columnIndex}>{content}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GuideDetailScreen({ initialLang: lang, entry }: { initialLang: Locale; entry: GuideEntry }) {
  const copy = guidesHubCopy[lang];
  const related = entry.relatedGuides.map(getGuideEntry).filter((item) => item !== undefined);
  return (
    <GuidesLayout lang={lang} currentPath={`/guides/${entry.slug}`}>
      <article className="guides-detail">
        <header className="editorial-hero">
          <nav className="editorial-crumb" aria-label={copy.breadcrumb}>
            <a className="site-text-link" href={localizedGuideHref('/guides', lang)}>
              <ArrowLeft size={15} aria-hidden="true" /> {copy.backToHub}
            </a>
          </nav>
          <h1>{entry.title[lang]}</h1>
          <p className="editorial-updated">{copy.updated} <time dateTime={entry.updatedAt}>{entry.updatedAt}</time></p>
        </header>

        <div className="editorial-body">
          <div className="guides-article">
            <figure className="guides-cover">
              <img src={entry.coverImage} alt="" width={1440} height={810} decoding="async" />
            </figure>
            <section className="guides-summary">
              <h2>{copy.summary}</h2>
              <p>{entry.summary[lang]}</p>
            </section>

            {entry.sections.map(({ heading, blocks }, sectionIndex) => (
              <section key={heading.en} className="guides-section">
                <h2>{heading[lang]}</h2>
                {blocks.map((block, blockIndex) => (
                  <GuideBlockContent key={blockIndex} block={block} lang={lang} id={`guide-table-${sectionIndex}-${blockIndex}`} />
                ))}
              </section>
            ))}

            {entry.references && (
              <section className="guides-section">
                <h2>{copy.sources}</h2>
                <ul>
                  {entry.references.map(({ href, label }) => (
                    <li key={href}><a className="site-text-link" href={href} target="_blank" rel="noopener noreferrer">{label[lang]}</a></li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <section className="guides-section">
            <h2>{copy.faq}</h2>
            <div className="editorial-faq guides-faq">
              {entry.faqs.map(({ q, a }) => (
                <details key={q.en}>
                  <summary>{q[lang]}<ChevronDown size={18} aria-hidden="true" /></summary>
                  <p>{a[lang]}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="guides-section">
            <h2>{copy.tools}</h2>
            <div className="editorial-grid guides-related-grid">
              {entry.relatedTools.map(({ href, label }) => (
                <a className="editorial-card" key={href} href={localizedGuideHref(href, lang)}>
                  <h3>{label[lang]}</h3>
                </a>
              ))}
            </div>
          </section>

          <section className="guides-section">
            <h2>{copy.related}</h2>
            <div className="editorial-grid guides-related-grid">
              {related.map((item) => (
                <a className="editorial-card" key={item.slug} href={localizedGuideHref(`/guides/${item.slug}`, lang)}>
                  <h3>{item.title[lang]}</h3>
                  <span className="editorial-card-cta">{copy.readGuide} <span aria-hidden="true">→</span></span>
                </a>
              ))}
            </div>
          </section>
          <GuidesCta lang={lang} />
        </div>
      </article>
    </GuidesLayout>
  );
}
