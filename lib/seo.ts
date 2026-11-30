import type { Metadata } from 'next';
import { guideCopy } from './guide-copy';
import { recruitmentCopy } from './recruitment-copy';
import { siteCopy } from './site-copy';
import type { Locale } from './types';

export const SITE_ORIGIN = 'https://mechanichead.com';
export const THAI_HOME_TITLE = 'ระบบ CRM โชว์รูมรถยนต์และเต็นท์รถมือสอง | MCar Lead';
export const THAI_HOME_DESCRIPTION =
  'MCar Lead ระบบจัดการลีดรถยนต์สำหรับโชว์รูมและเต็นท์รถมือสอง มอบหมายงานฝ่ายขาย ติดตามลูกค้าผ่านมือถือ และนัดทดลองขับ ทดลองใช้ฟรี 30 วัน';

const SITE_NAME = 'MCar Lead';
const SCHEMA_CONTEXT = 'https://schema.org';
const paths = { home: '/', pilot: '/pilot', guide: '/guide', privacy: '/privacy' } as const;
const ogLocales = { th: 'th_TH', en: 'en_US', zh: 'zh_CN' } as const;
const languageTags = { th: 'th', en: 'en', zh: 'zh-Hans' } as const;
const siteLanguages = Object.values(languageTags);

type PublicPage = keyof typeof paths;
export type LocalizedPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
type FaqItem = { question: string; answer: string };

const pageCopy: Record<PublicPage, Record<Locale, { title: string; description: string }>> = {
  home: {
    th: { title: THAI_HOME_TITLE, description: THAI_HOME_DESCRIPTION },
    en: {
      title: 'Car Dealership CRM for Thailand | MCar Lead',
      description: 'MCar Lead brings automotive lead management, mobile sales follow-up and test-drive scheduling into one CRM for new and used car dealerships in Thailand.',
    },
    zh: {
      title: '泰国汽车经销商 CRM 与线索管理系统 | MCar Lead',
      description: 'MCar Lead 为泰国新车与二手车经销商提供线索管理系统，统一处理线索分配与跟进、试驾预约和月度对账。支持手机浏览器，开放 30 天免费试用。',
    },
  },
  pilot: {
    th: {
      title: 'ทดลองใช้ระบบ CRM จัดการลีดรถยนต์ฟรี 30 วัน',
      description: 'ทดลองใช้ฟรี 30 วันสำหรับโชว์รูมรถยนต์และเต็นท์รถมือสองในกรุงเทพฯ และปริมณฑล มอบหมายลีด ติดตามลูกค้าผ่านมือถือ และนัดทดลองขับโดยไม่ต้องดาวน์โหลดแอป',
    },
    en: {
      title: 'Free 30-Day Car Dealership CRM Pilot',
      description: 'A free 30-day pilot for new and used car dealerships in Greater Bangkok. Assign leads, follow up on mobile and schedule test drives. No credit card required.',
    },
    zh: {
      title: '汽车经销商 CRM 免费试用 30 天',
      description: '曼谷及周边的新车与二手车经销商可申请 30 天免费试用。使用 MCar Lead 分配购车线索，在手机浏览器跟进客户与预约试驾，无需信用卡。',
    },
  },
  guide: {
    th: {
      title: 'คู่มือเริ่มใช้ CRM สำหรับโชว์รูมรถ',
      description: 'คู่มือ MCar Lead สำหรับผู้จัดการโชว์รูมและทีมขาย เรียนรู้การเข้าสู่ระบบ รับและมอบหมายลีดรถยนต์ ติดตามลูกค้า และนัดทดลองขับ',
    },
    en: {
      title: 'Dealership CRM Getting Started Guide',
      description: 'Learn how to sign in, capture and assign leads, follow up with customers and manage test drives in MCar Lead. A practical guide for dealership managers and sales teams.',
    },
    zh: {
      title: '汽车经销商 CRM 使用指南',
      description: '面向门店经理和销售团队的 MCar Lead 上手指南，介绍如何登录、录入和分配购车线索、跟进客户及安排试驾。',
    },
  },
  privacy: {
    th: {
      title: 'นโยบายความเป็นส่วนตัว',
      description: 'ดูว่า MCar Lead รวบรวม ใช้ จัดเก็บ และเปิดเผยข้อมูลบัญชี ข้อมูลการเข้าสู่ระบบด้วย Google และข้อมูลโชว์รูมอย่างไร รวมถึงวิธีขอเข้าถึง แก้ไข หรือลบข้อมูล',
    },
    en: {
      title: 'Privacy Policy',
      description: 'Read how MCar Lead handles account, Google sign-in and dealership data, and how to request access, correction or deletion.',
    },
    zh: {
      title: '隐私政策',
      description: '了解 MCar Lead 如何收集、使用、保存和共享账户、Google 登录及门店资料，以及如何申请访问、更正或删除数据。',
    },
  },
};

export function resolveLang(value: unknown): Locale {
  return value === 'en' || value === 'zh' ? value : 'th';
}

function pagePath(page: PublicPage, lang: Locale) {
  const path = paths[page];
  return lang === 'th' ? path : `${path}?lang=${lang}`;
}

function pageUrl(page: PublicPage, lang: Locale) {
  return new URL(pagePath(page, lang), SITE_ORIGIN).href;
}

export function buildPageMetadata(page: PublicPage, lang: Locale): Metadata {
  const { title, description } = pageCopy[page][lang];
  const socialTitle = page === 'home' ? title : `${title} · ${SITE_NAME}`;
  const canonical = pagePath(page, lang);
  const imagePage = page === 'pilot' ? 'pilot' : 'home';
  const ogImagePath = `/og/${imagePage}-${lang}.png`;
  const locale = ogLocales[lang];

  return {
    title: page === 'home' ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      languages: {
        th: pagePath(page, 'th'),
        en: pagePath(page, 'en'),
        'zh-Hans': pagePath(page, 'zh'),
        'x-default': paths[page],
      },
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      siteName: SITE_NAME,
      type: 'website',
      locale,
      alternateLocale: Object.values(ogLocales).filter((alternate) => alternate !== locale),
      images: [{ url: ogImagePath, width: 1200, height: 630, alt: pageCopy[imagePage][lang].title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [ogImagePath],
    },
  };
}

function faqPage(items: readonly FaqItem[], lang: Locale) {
  return {
    '@type': 'FAQPage',
    inLanguage: languageTags[lang],
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

function breadcrumbs(page: Exclude<PublicPage, 'home'>, lang: Locale) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: pageUrl('home', lang) },
      { '@type': 'ListItem', position: 2, name: pageCopy[page][lang].title, item: pageUrl(page, lang) },
    ],
  };
}

function softwareApplication(lang: Locale) {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${SITE_ORIGIN}/#software`,
    name: SITE_NAME,
    description: pageCopy.home[lang].description,
    url: pageUrl('home', lang),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web browser',
    inLanguage: siteLanguages,
    areaServed: 'TH',
    offers: {
      '@type': 'Offer',
      name: pageCopy.pilot[lang].title,
      description: `${pageCopy.pilot[lang].description} ${recruitmentCopy[lang].trial}`,
      url: pageUrl('pilot', lang),
      price: '0',
      priceCurrency: 'THB',
      areaServed: 'TH',
    },
  };
}

export function homeJsonLd(lang: Locale) {
  const { faqQ, faqA } = siteCopy[lang];
  const organizationId = `${SITE_ORIGIN}/#organization`;

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: SITE_NAME,
        url: pageUrl('home', 'th'),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        name: SITE_NAME,
        url: pageUrl('home', 'th'),
        inLanguage: siteLanguages,
        publisher: { '@id': organizationId },
      },
      softwareApplication(lang),
      faqPage(faqQ.map((question, index) => ({ question, answer: faqA[index] })), lang),
    ],
  };
}

export function pilotJsonLd(lang: Locale) {
  const { faqQ, faqA } = recruitmentCopy[lang];
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('pilot', lang),
      softwareApplication(lang),
      faqPage(faqQ.map((question, index) => ({ question, answer: faqA[index] })), lang),
    ],
  };
}

export function guideJsonLd(lang: Locale) {
  const guide = guideCopy[lang];
  const url = pageUrl('guide', lang);

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('guide', lang),
      {
        '@type': 'HowTo',
        name: guide.title,
        description: guide.intro,
        url,
        inLanguage: languageTags[lang],
        step: guide.sections.map(({ id, title, steps }, index) => ({
          '@type': 'HowToSection',
          name: title,
          position: index + 1,
          url: `${url}#${id}`,
          itemListElement: steps.map(([name, text], stepIndex) => ({
            '@type': 'HowToStep',
            name,
            text,
            position: stepIndex + 1,
          })),
        })),
      },
    ],
  };
}

export function privacyJsonLd(lang: Locale) {
  const { title, description } = pageCopy.privacy[lang];

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('privacy', lang),
      {
        '@type': 'WebPage',
        name: title,
        description,
        url: pageUrl('privacy', lang),
        inLanguage: languageTags[lang],
      },
    ],
  };
}
