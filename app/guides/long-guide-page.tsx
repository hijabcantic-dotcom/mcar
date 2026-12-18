import type { Metadata } from 'next';
import JsonLd from '../../components/json-ld';
import { guidesHubCopy } from '../../lib/guides-data';
import { loadLongGuide } from '../../lib/long-guide-markdown';
import type { LongGuideMeta } from '../../lib/long-guides-registry';
import { SITE_ORIGIN, siteOrganization } from '../../lib/seo';
import { guideLanguageTags, localizedGuideHref, longGuideLanguages } from './guides-paths';
import { LongGuideScreen } from './long-guide-screen';

function readGuide(longMeta: LongGuideMeta) {
  const guide = loadLongGuide(longMeta.slug, longMeta.fallbackDescription, longMeta.imageSlug);
  return {
    guide,
    pageUrl: `${SITE_ORIGIN}/guides/${longMeta.slug}`,
    coverUrl: SITE_ORIGIN + (guide.coverImage?.src ?? longMeta.coverImage),
  };
}

export function longGuideMetadata(longMeta: LongGuideMeta): Metadata {
  const { guide, pageUrl, coverUrl } = readGuide(longMeta);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/guides/${longMeta.slug}`, languages: longGuideLanguages(longMeta) },
    openGraph: {
      title: `${guide.title} · MCar Lead`,
      description: guide.description,
      url: pageUrl,
      siteName: 'MCar Lead',
      type: 'article',
      modifiedTime: longMeta.updatedAt,
      images: [{ url: coverUrl, alt: guide.title }],
    },
  };
}

export function LongGuidePage({ longMeta }: { longMeta: LongGuideMeta }) {
  const { guide, pageUrl, coverUrl } = readGuide(longMeta);
  const { lang, editions } = longMeta;
  const inLanguage = guideLanguageTags[lang];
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
        datePublished: longMeta.updatedAt,
        dateModified: longMeta.updatedAt,
        inLanguage,
        author: { '@type': 'Organization', name: 'MCar Lead', url: SITE_ORIGIN },
        publisher: siteOrganization,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: SITE_ORIGIN + localizedGuideHref('/', lang) },
          { '@type': 'ListItem', position: 2, name: guidesHubCopy[lang].eyebrow, item: SITE_ORIGIN + localizedGuideHref('/guides', lang) },
          { '@type': 'ListItem', position: 3, name: guide.title, item: pageUrl },
        ],
      },
      ...(guide.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              inLanguage,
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
      <LongGuideScreen lang={lang} guide={guide} editions={editions} />
    </>
  );
}
