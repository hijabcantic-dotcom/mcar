import type { Metadata } from 'next';
import JsonLd from '../../../components/json-ld';
import { loadLongGuide } from '../../../lib/long-guide-markdown';
import { SITE_ORIGIN, siteOrganization } from '../../../lib/seo';
import { LongGuideScreen } from '../long-guide-screen';

const SLUG = 'thai-used-car-crm-tent-rot';
const FALLBACK_DESC =
  'เปรียบเทียบระบบ CRM เต็นท์รถมือสองในไทยปี 2569 ราคาจริงเป็นบาท ตั้งแต่ MCar Lead ฿1,490/เดือน, BossCarSoft, TENTCAR และ LINE OA พร้อมเช็กลิสต์ก่อนตัดสินใจ';
const UPDATED_AT = '2026-12-16';

export async function generateMetadata(): Promise<Metadata> {
  const guide = loadLongGuide(SLUG, FALLBACK_DESC);
  const url = `${SITE_ORIGIN}/guides/${SLUG}`;
  const ogImage = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}/images/guides/${SLUG}/mcar-demo-dashboard.png`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `/guides/${SLUG}`,
      languages: {
        th: `/guides/${SLUG}`,
        en: '/guides/used-car-dealer-crm',
      },
    },
    openGraph: {
      title: `${guide.title} · MCar Lead`,
      description: guide.description,
      url,
      siteName: 'MCar Lead',
      type: 'article',
      modifiedTime: UPDATED_AT,
      images: [{ url: ogImage, alt: guide.title }],
    },
  };
}

export default function Page() {
  const guide = loadLongGuide(SLUG, FALLBACK_DESC);
  const pageUrl = `${SITE_ORIGIN}/guides/${SLUG}`;
  const coverUrl = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}/images/guides/${SLUG}/mcar-demo-dashboard.png`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        image: { '@type': 'ImageObject', url: coverUrl },
        datePublished: UPDATED_AT,
        dateModified: UPDATED_AT,
        inLanguage: 'th',
        author: { '@type': 'Organization', name: 'MCar Lead', url: SITE_ORIGIN },
        publisher: siteOrganization,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'คู่มือเต็นท์รถ', item: `${SITE_ORIGIN}/guides` },
          { '@type': 'ListItem', position: 3, name: guide.title, item: pageUrl },
        ],
      },
      ...(guide.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: guide.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.q,
                acceptedAnswer: { '@type': 'Answer', text: faq.aText },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <LongGuideScreen
        lang="th"
        guide={guide}
        editionLink={{
          href: '/guides/used-car-dealer-crm',
          label: 'Read English Edition (Used Car Dealer CRM)',
        }}
      />
    </>
  );
}
