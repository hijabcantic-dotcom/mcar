import type { Metadata } from 'next';
import JsonLd from '../../../components/json-ld';
import { loadLongGuide } from '../../../lib/long-guide-markdown';
import { SITE_ORIGIN, siteOrganization } from '../../../lib/seo';
import { LongGuideScreen } from '../long-guide-screen';

const SLUG = 'used-car-dealer-crm';
const FALLBACK_DESC =
  'Compare used car dealer CRM costs in 2026 for independent Thai and Southeast Asian showrooms, from ฿1,490/mo MCar Lead to BossCarSoft, TENTCAR, and US dealer tools.';
const UPDATED_AT = '2026-12-16';

export async function generateMetadata(): Promise<Metadata> {
  const guide = loadLongGuide(SLUG, FALLBACK_DESC);
  const url = `${SITE_ORIGIN}/guides/${SLUG}`;
  const ogImage = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}/images/guides/${SLUG}/mcar-og-home-th.png`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: `/guides/${SLUG}`,
      languages: {
        en: `/guides/${SLUG}`,
        th: '/guides/thai-used-car-crm-tent-rot',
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
  const coverUrl = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}/images/guides/${SLUG}/mcar-og-home-th.png`;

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
        inLanguage: 'en',
        author: { '@type': 'Organization', name: 'MCar Lead', url: SITE_ORIGIN },
        publisher: siteOrganization,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: `${SITE_ORIGIN}/?lang=en` },
          { '@type': 'ListItem', position: 2, name: 'Dealership Guides', item: `${SITE_ORIGIN}/guides?lang=en` },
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
        lang="en"
        guide={guide}
        editionLink={{
          href: '/guides/thai-used-car-crm-tent-rot',
          label: 'อ่านฉบับภาษาไทย (ระบบ CRM เต็นท์รถ)',
        }}
      />
    </>
  );
}
