import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '../../../components/json-ld';
import { getGuideEntry, guideEntries, guidesHubCopy } from '../../../lib/guides-data';
import { SITE_ORIGIN, resolveLang, siteOrganization, type LocalizedPageProps } from '../../../lib/seo';
import { guideAlternates, guideLanguageTags, localizedGuideHref } from '../guides-paths';
import { GuideDetailScreen } from '../guides-screen';

type PageProps = LocalizedPageProps & { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guideEntries.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const entry = getGuideEntry((await params).slug);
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
  const entry = getGuideEntry((await params).slug);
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
