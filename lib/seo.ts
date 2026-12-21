import type { Metadata } from 'next';
import { calculatorCopy } from './calculator-copy';
import { guideCopy } from './guide-copy';
import { loanCalculatorCopy } from './loan-calculator-copy';
import { getLoanModelCopy } from './loan-model-copy';
import { marginCalculatorCopy } from './margin-calculator-copy';
import { scriptTemplatesCopy } from './script-templates-copy';
import type { ThaiCarModel } from './thai-car-models';
import { transferFeeCopy } from './transfer-fee-copy';
import { pdpaCopy } from './pdpa-template-copy';
import { recruitmentCopy } from './recruitment-copy';
import { getPricingConfig, REFUND_WINDOW_DAYS } from './pricing-config';
import { pricingCopy } from './pricing-copy';
import { REFUND_EFFECTIVE_DATE, refundCopy } from './refund-copy';
import { PUBLIC_SOCIAL_DEFAULTS } from './site-config';
import { publicGrowthCopy, siteCopy } from './site-copy';
import type { Locale } from './types';

export const SITE_ORIGIN = 'https://mechanichead.com';
export const THAI_HOME_TITLE = 'ระบบ CRM โชว์รูมรถยนต์และเต็นท์รถมือสอง · MCar Lead';
export const THAI_HOME_DESCRIPTION =
  'MCar Lead ระบบจัดการลีดรถยนต์สำหรับโชว์รูมและเต็นท์รถ มอบหมายงานฝ่ายขาย ติดตามนัดทดลองขับผ่านมือถือ และสรุปยอดประจำเดือนในที่เดียว';

const SITE_NAME = 'MCar Lead';
const SCHEMA_CONTEXT = 'https://schema.org';
export const siteOrganization = {
  '@type': 'Organization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: SITE_ORIGIN,
  logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/apple-touch-icon.png`, width: 180, height: 180 },
};

const organization = {
  ...siteOrganization,
  url: `${SITE_ORIGIN}/`,
  email: PUBLIC_SOCIAL_DEFAULTS.supportEmail,
  sameAs: [
    'https://github.com/hijabcantic-dotcom/thai-car-loan-vat-calculator',
    'https://www.saashub.com/mcar-lead',
    'https://alternativeto.net/software/mcar-lead/',
    PUBLIC_SOCIAL_DEFAULTS.facebookUrl,
    PUBLIC_SOCIAL_DEFAULTS.lineUrl,
  ],
};
const paths = {
  home: '/',
  pilot: '/pilot',
  demo: '/demo',
  guide: '/guide',
  calculator: '/calculator',
  loanCalculator: '/loan-calculator',
  pdpaTemplate: '/pdpa-template',
  marginCalculator: '/margin-calculator',
  transferFeeCalculator: '/transfer-fee-calculator',
  scriptTemplates: '/script-templates',
  privacy: '/privacy',
  terms: '/terms',
  pricing: '/pricing',
  refund: '/refund',
} as const;
const ogLocales = { th: 'th_TH', en: 'en_US', zh: 'zh_CN' } as const;
const languageTags = { th: 'th', en: 'en', zh: 'zh-Hans' } as const;
const siteLanguages = Object.values(languageTags);

type PublicPage = keyof typeof paths;
export type LocalizedPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
type FaqItem = { question: string; answer: string };

function toolPageCopy(copy: Record<Locale, { title: string; intro: string }>) {
  const metadata = ({ title, intro }: { title: string; intro: string }) => ({ title, description: intro });
  return { th: metadata(copy.th), en: metadata(copy.en), zh: metadata(copy.zh) };
}

const pageCopy: Record<PublicPage, Record<Locale, { title: string; description: string }>> = {
  home: {
    th: { title: THAI_HOME_TITLE, description: THAI_HOME_DESCRIPTION },
    en: {
      title: 'Car Dealership CRM for Thailand · MCar Lead',
      description: 'MCar Lead helps car dealerships in Thailand capture leads, assign salespeople and manage mobile follow-ups and test drives in one workspace.',
    },
    zh: {
      title: '泰国汽车经销商线索管理 CRM · MCar Lead',
      description: 'MCar Lead 专注服务泰国新车与二手车经销商，集中归集购车线索、快速分配销售、手机跟进并预约试驾，支持泰英中三语协作。',
    },
  },
  pilot: {
    th: {
      title: 'ทดลองใช้ฟรี 30 วัน ระบบ CRM โชว์รูมรถ',
      description: 'สมัครทดลองใช้ MCar Lead ฟรี 30 วัน สำหรับโชว์รูมและเต็นท์รถในกรุงเทพฯ และปริมณฑล พร้อมสาธิตระบบ 15 นาที ไม่ต้องใช้บัตรเครดิต',
    },
    en: {
      title: 'Free 30-Day Car Dealership CRM Pilot',
      description: 'Apply for a free 30-day MCar Lead pilot for dealerships in Greater Bangkok. Includes a 15-minute live demo and onboarding. No credit card required.',
    },
    zh: {
      title: '汽车经销商 CRM 免费试用 30 天',
      description: '曼谷及周边汽车经销商可申请 MCar Lead 30 天免费试用，包含 15 分钟产品演示与团队上手协助，无需信用卡，到期无自动扣费。',
    },
  },
  guide: {
    th: {
      title: 'คู่มือเริ่มต้นใช้งานสำหรับผู้จัดการและฝ่ายขาย',
      description: 'คู่มือใช้งาน MCar Lead สำหรับโชว์รูมรถยนต์ ตั้งแต่การเข้าสู่ระบบ รับและมอบหมายลีด ติดตามลูกค้า ไปจนถึงการนัดทดลองขับ',
    },
    en: {
      title: 'Dealership CRM Quick-Start Guide',
      description: 'Step-by-step guide for dealership managers and sales teams: sign in, capture and assign leads, log follow-ups and manage test drives.',
    },
    zh: {
      title: '汽车经销商 CRM 使用指南',
      description: 'MCar Lead 单店上手指南：覆盖账号登录、录入与分配购车线索、销售手机端跟进客户及安排试驾全流程。',
    },
  },
  calculator: {
    th: {
      title: 'คำนวณลีดตกหล่นและแจกฟรีตาราง Excel เต็นท์รถ',
      description: 'เครื่องมือฟรีคำนวณยอดขายที่หายไปจากลีดตกหล่น พร้อมดาวน์โหลดตาราง Excel ติดตามลูกค้าและนัดทดลองขับสำหรับโชว์รูมและเต็นท์รถมือสองในไทย',
    },
    en: {
      title: 'Dealership Lead-Loss Calculator & Free Excel Template',
      description: 'Free interactive calculator for car showrooms in Thailand to estimate missed-lead revenue loss, plus a downloadable Excel lead and test-drive tracker template.',
    },
    zh: {
      title: '车行漏单损失计算器与免费客户跟进 Excel 模板',
      description: '免费测算泰国二手车行与新能源展厅因漏跟进造成的月度毛利损失，并一键下载无乱码中泰英客户跟进与试驾预约 Excel 模板。',
    },
  },
  demo: toolPageCopy(publicGrowthCopy),
  loanCalculator: toolPageCopy(loanCalculatorCopy),
  pdpaTemplate: toolPageCopy(pdpaCopy),
  marginCalculator: toolPageCopy(marginCalculatorCopy),
  transferFeeCalculator: toolPageCopy(transferFeeCopy),
  scriptTemplates: toolPageCopy(scriptTemplatesCopy),
  privacy: {
    th: {
      title: 'นโยบายความเป็นส่วนตัว',
      description: 'รายละเอียดการเก็บ ใช้ และปกป้องข้อมูลบัญชี การเข้าสู่ระบบด้วย Google และข้อมูลโชว์รูมของ MCar Lead พร้อมช่องทางติดต่อขอลบหรือแก้ไขข้อมูล',
    },
    en: {
      title: 'Privacy Policy',
      description: 'How MCar Lead collects, uses and protects account, Google sign-in and dealership data, plus how to request data access or deletion.',
    },
    zh: {
      title: '隐私政策',
      description: '了解 MCar Lead 如何收集、使用与保护您的账号、Google 登录授权与门店业务数据，以及如何申请查阅、更正或删除资料。',
    },
  },
  pricing: {
    th: {
      title: pricingCopy.th.title,
      description: 'เปรียบเทียบแพ็กเกจ Starter และ Pro ของ MCar Lead ดูราคารายเดือนและรายปี และเริ่มทดลองใช้ CRM สำหรับโชว์รูมฟรี 30 วัน',
    },
    en: {
      title: pricingCopy.en.title,
      description: 'Compare MCar Lead Starter and Pro pricing per showroom, see monthly and annual rates in Thai baht, and start a free 30-day pilot.',
    },
    zh: {
      title: pricingCopy.zh.title,
      description: '比较 MCar Lead Starter 和 Pro 的按门店月付、年付价格（泰铢），申请 30 天免费试用。',
    },
  },
  refund: {
    th: {
      title: refundCopy.th.title,
      description: `วิธีขอคืนเงินเต็มจำนวนภายใน ${REFUND_WINDOW_DAYS} วันหลังชำระค่า MCar Lead ครั้งแรก วิธียกเลิกก่อนต่ออายุ และระยะเวลาคืนเงินผ่าน Paddle`,
    },
    en: {
      title: refundCopy.en.title,
      description: `Request a full refund within ${REFUND_WINDOW_DAYS} days of your first paid MCar Lead charge. Learn how to cancel before renewal and when Paddle refunds arrive.`,
    },
    zh: {
      title: refundCopy.zh.title,
      description: `了解如何在 MCar Lead 首次扣款后 ${REFUND_WINDOW_DAYS} 天内申请全额退款、在续费前取消订阅，以及 Paddle 退款到账时间。`,
    },
  },
  terms: {
    th: {
      title: 'ข้อกำหนดการให้บริการ',
      description: 'ข้อกำหนดการใช้งานระบบ MCar Lead เงื่อนไขการทดลองใช้ แพ็กเกจแบบชำระเงิน การคืนเงิน สิทธิ์การเข้าถึง และกรรมสิทธิ์ข้อมูลลูกค้า',
    },
    en: {
      title: 'Terms of Service',
      description: 'MCar Lead terms for the free showroom pilot, paid subscriptions and refunds, account access, and customer data ownership.',
    },
    zh: {
      title: '服务条款',
      description: 'MCar Lead 服务使用条款，包含 免费试用、付费订阅与退款、门店账号权限及客户数据归属。',
    },
  },
};

export function resolveLang(value: unknown): Locale {
  return value === 'en' || value === 'zh' ? value : 'th';
}

export function resolvePilotDealer(value?: string | string[]): string {
  const dealer = Array.isArray(value) ? value.find((entry) => typeof entry === 'string') : value;
  if (typeof dealer !== 'string') return '';

  return dealer.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
}

function localizedPath(path: string, lang: Locale) {
  return lang === 'th' ? path : `${path}?lang=${lang}`;
}

function pageUrl(page: PublicPage, lang: Locale) {
  return new URL(localizedPath(paths[page], lang), SITE_ORIGIN).href;
}

export function buildPageMetadata(page: PublicPage, lang: Locale): Metadata {
  return pageMetadata(paths[page], lang, pageCopy[page][lang]);
}

function pageMetadata(path: string, lang: Locale, { title, description }: { title: string; description: string }): Metadata {
  const isHome = path === paths.home;
  const socialTitle = isHome ? title : `${title} · ${SITE_NAME}`;
  const canonical = localizedPath(path, lang);
  const imagePage = path === paths.pilot ? 'pilot' : 'home';
  const ogImagePath = `/og/${imagePage}-${lang}.png`;
  const locale = ogLocales[lang];

  return {
    title: isHome ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      languages: {
        th: localizedPath(path, 'th'),
        en: localizedPath(path, 'en'),
        'zh-Hans': localizedPath(path, 'zh'),
        'x-default': path,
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
  const { currency, plans: { starter, pro } } = getPricingConfig();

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
      '@type': 'AggregateOffer',
      lowPrice: String(starter.monthlyPrice),
      highPrice: String(pro.monthlyPrice),
      priceCurrency: currency,
      offerCount: 2,
      url: pageUrl('pricing', lang),
      description: pageCopy.pricing[lang].description,
    },
  };
}

export function homeJsonLd(lang: Locale) {
  const { faqQ, faqA } = siteCopy[lang];

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      organization,
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        name: SITE_NAME,
        url: pageUrl('home', 'th'),
        inLanguage: siteLanguages,
        publisher: { '@id': organization['@id'] },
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
      organization,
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

type ToolPage = 'calculator' | 'loanCalculator' | 'pdpaTemplate' | 'marginCalculator' | 'transferFeeCalculator' | 'scriptTemplates';

function toolJsonLd(
  page: ToolPage,
  lang: Locale,
  { faqQ, faqA }: { faqQ: readonly string[]; faqA: readonly string[] },
) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      webApplication(pageCopy[page][lang], pageUrl(page, lang), lang),
      faqPage(faqQ.map((question, index) => ({ question, answer: faqA[index] })), lang),
      breadcrumbs(page, lang),
    ],
  };
}

export function calculatorJsonLd(lang: Locale) {
  return toolJsonLd('calculator', lang, calculatorCopy[lang]);
}

export function loanCalculatorJsonLd(lang: Locale) {
  return toolJsonLd('loanCalculator', lang, loanCalculatorCopy[lang]);
}

export function pdpaTemplateJsonLd(lang: Locale) {
  return toolJsonLd('pdpaTemplate', lang, pdpaCopy[lang]);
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

export function termsJsonLd(lang: Locale) {
  const { title, description } = pageCopy.terms[lang];

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('terms', lang),
      {
        '@type': 'WebPage',
        name: title,
        description,
        url: pageUrl('terms', lang),
        inLanguage: languageTags[lang],
      },
    ],
  };
}

export function pricingJsonLd(lang: Locale) {
  const { title, description } = pageCopy.pricing[lang];
  const software = softwareApplication(lang);

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('pricing', lang),
      {
        '@type': 'WebPage',
        name: title,
        description,
        url: pageUrl('pricing', lang),
        inLanguage: languageTags[lang],
        mainEntity: { '@id': software['@id'] },
      },
      software,
      faqPage(pricingCopy[lang].faq, lang),
    ],
  };
}

export function refundJsonLd(lang: Locale) {
  const { title, description } = pageCopy.refund[lang];

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      breadcrumbs('refund', lang),
      siteOrganization,
      {
        '@type': 'WebPage',
        name: title,
        description,
        url: pageUrl('refund', lang),
        inLanguage: languageTags[lang],
        dateModified: REFUND_EFFECTIVE_DATE,
        publisher: { '@id': siteOrganization['@id'] },
      },
    ],
  };
}

function webApplication({ title, description }: { title: string; description: string }, url: string, lang: Locale) {
  return {
    '@type': 'WebApplication',
    name: title,
    description,
    url,
    inLanguage: languageTags[lang],
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'THB' },
  };
}

export function demoJsonLd(lang: Locale) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [webApplication(pageCopy.demo[lang], pageUrl('demo', lang), lang), breadcrumbs('demo', lang)],
  };
}

export function marginCalculatorJsonLd(lang: Locale) {
  return toolJsonLd('marginCalculator', lang, marginCalculatorCopy[lang]);
}

export function transferFeeCalculatorJsonLd(lang: Locale) {
  return toolJsonLd('transferFeeCalculator', lang, transferFeeCopy[lang]);
}

export function scriptTemplatesJsonLd(lang: Locale) {
  return toolJsonLd('scriptTemplates', lang, scriptTemplatesCopy[lang]);
}

export function buildLoanModelMetadata(model: ThaiCarModel, lang: Locale): Metadata {
  const { title, intro } = getLoanModelCopy(model, lang);
  return pageMetadata(`${paths.loanCalculator}/${model.slug}`, lang, { title, description: intro });
}

export function loanModelJsonLd(model: ThaiCarModel, lang: Locale) {
  const { title, intro, faqQ, faqA } = getLoanModelCopy(model, lang);
  const path = localizedPath(`${paths.loanCalculator}/${model.slug}`, lang);
  const url = new URL(path, SITE_ORIGIN).href;
  const trail = breadcrumbs('loanCalculator', lang);
  trail.itemListElement.push({ '@type': 'ListItem', position: 3, name: model.name, item: url });

  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      webApplication({ title, description: intro }, url, lang),
      faqPage(faqQ.map((question, index) => ({ question, answer: faqA[index] })), lang),
      trail,
    ],
  };
}
