import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '../../../components/json-ld';
import { getGuideEntry, guideEntries, guidesHubCopy } from '../../../lib/guides-data';
import { loadLongGuide } from '../../../lib/long-guide-markdown';
import { getLongGuideMeta, longGuidesRegistry } from '../../../lib/long-guides-registry';
import { SITE_ORIGIN, resolveLang, siteOrganization, type LocalizedPageProps } from '../../../lib/seo';
import { guideAlternates, guideLanguageTags, localizedGuideHref } from '../guides-paths';
import { GuideDetailScreen } from '../guides-screen';
import { LongGuideScreen } from '../long-guide-screen';

type PageProps = LocalizedPageProps & { params: Promise<{ slug: string }> };

const DEDICATED_LONG_SLUGS = new Set(['used-car-dealer-crm', 'thai-used-car-crm-tent-rot']);

export function generateStaticParams() {
  return [
    ...guideEntries.map(({ slug }) => ({ slug })),
    ...longGuidesRegistry
      .filter(({ slug }) => !DEDICATED_LONG_SLUGS.has(slug))
      .map(({ slug }) => ({ slug })),
  ];
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const longMeta = getLongGuideMeta(slug);
  if (longMeta) {
    const guide = loadLongGuide(longMeta.slug, longMeta.fallbackDescription);
    const url = `${SITE_ORIGIN}/guides/${longMeta.slug}`;
    const ogImage = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}${longMeta.coverImage}`;
    const languages: Record<string, string> = { [longMeta.lang]: `/guides/${longMeta.slug}` };
    if (longMeta.pairedSlug) {
      languages[longMeta.lang === 'th' ? 'en' : 'th'] = `/guides/${longMeta.pairedSlug}`;
    }
    return {
      title: guide.title,
      description: guide.description,
      alternates: { canonical: `/guides/${longMeta.slug}`, languages },
      openGraph: {
        title: `${guide.title} · MCar Lead`,
        description: guide.description,
        url,
        siteName: 'MCar Lead',
        type: 'article',
        modifiedTime: longMeta.updatedAt,
        images: [{ url: ogImage, alt: guide.title }],
      },
    };
  }

  const entry = getGuideEntry(slug);
  if (!entry) notFound();
  const lang = resolveLang((await searchParams).lang);
  const title = entry.title[lang];
  const description = entry.summary[lang];
  const alternates = guideAlternates(`/guides/${entry.slug}`, lang);
  return {
    title,
    description,
    alternates,
    openGraph: {
      title: `${title} · MCar Lead`,
      description,
      url: alternates.canonical,
      siteName: 'MCar Lead',
      type: 'article',
      modifiedTime: entry.updatedAt,
      images: [{ url: `${SITE_ORIGIN}${entry.coverImage}`, width: 1440, height: 810, alt: title }],
    },
  };
}

export default async function Page({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const longMeta = getLongGuideMeta(slug);
  if (longMeta) {
    const guide = loadLongGuide(longMeta.slug, longMeta.fallbackDescription);
    const pageUrl = `${SITE_ORIGIN}/guides/${longMeta.slug}`;
    const coverUrl = guide.coverImage ? `${SITE_ORIGIN}${guide.coverImage.src}` : `${SITE_ORIGIN}${longMeta.coverImage}`;
    const isThai = longMeta.lang === 'th';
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
          inLanguage: longMeta.lang,
          author: { '@type': 'Organization', name: 'MCar Lead', url: SITE_ORIGIN },
          publisher: siteOrganization,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: isThai ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/?lang=en` },
            { '@type': 'ListItem', position: 2, name: isThai ? 'คู่มือเต็นท์รถ' : 'Dealership Guides', item: isThai ? `${SITE_ORIGIN}/guides` : `${SITE_ORIGIN}/guides?lang=en` },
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
        <LongGuideScreen lang={longMeta.lang} guide={guide} />
      </>
    );
  }

  const entry = getGuideEntry(slug);
  if (!entry) notFound();
  const lang = resolveLang((await searchParams).lang);
  const title = entry.title[lang];
  const pageUrl = SITE_ORIGIN + localizedGuideHref(`/guides/${entry.slug}`, lang);
  const hubUrl = SITE_ORIGIN + localizedGuideHref('/guides', lang);
  const homeUrl = SITE_ORIGIN + localizedGuideHref('/', lang);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: title,
        description: entry.summary[lang],
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        image: { '@type': 'ImageObject', url: `${SITE_ORIGIN}${entry.coverImage}`, width: 1440, height: 810 },
        datePublished: entry.updatedAt,
        dateModified: entry.updatedAt,
        inLanguage: guideLanguageTags[lang],
        author: { '@type': 'Organization', name: 'MCar Lead', url: SITE_ORIGIN },
        publisher: siteOrganization,
        ...(entry.references && { citation: entry.references.map(({ href }) => href) }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: guidesHubCopy[lang].eyebrow, item: hubUrl },
          { '@type': 'ListItem', position: 3, name: title, item: pageUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: entry.faqs.map(({ q, a }) => ({
          '@type': 'Question',
          name: q[lang],
          acceptedAnswer: { '@type': 'Answer', text: a[lang] },
        })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <GuideDetailScreen initialLang={lang} entry={entry} />
    </>
  );
}
