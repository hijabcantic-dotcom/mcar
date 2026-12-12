import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '../../../components/json-ld';
import { compareEntries, compareHubCopy, getCompareEntry } from '../../../lib/compare-data';
import { SITE_ORIGIN, resolveLang, type LocalizedPageProps } from '../../../lib/seo';
import type { Locale } from '../../../lib/types';
import { CompareDetailScreen } from '../compare-screen';

type PageProps = LocalizedPageProps & { params: Promise<{ slug: string }> };

const coverImage = { url: `${SITE_ORIGIN}/images/visuals/showroom-glass.jpg`, width: 1440, height: 810 };

export function generateStaticParams() {
  return compareEntries.map(({ slug }) => ({ slug }));
}

function detailPath(slug: string, lang: Locale) {
  return lang === 'th' ? `/compare/${slug}` : `/compare/${slug}?lang=${lang}`;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const entry = getCompareEntry((await params).slug);
  if (!entry) notFound();
  const lang = resolveLang((await searchParams).lang);
  const canonical = detailPath(entry.slug, lang);

  return {
    title: entry.title[lang],
    description: entry.metaDescription[lang],
    alternates: {
      canonical,
      languages: {
        th: `/compare/${entry.slug}`,
        en: `/compare/${entry.slug}?lang=en`,
        'zh-Hans': `/compare/${entry.slug}?lang=zh`,
        'x-default': `/compare/${entry.slug}`,
      },
    },
    openGraph: {
      title: `${entry.title[lang]} · MCar Lead`,
      description: entry.metaDescription[lang],
      url: canonical,
      siteName: 'MCar Lead',
      type: 'article',
      images: [{ ...coverImage, alt: entry.title[lang] }],
    },
  };
}

export default async function Page({ params, searchParams }: PageProps) {
  const entry = getCompareEntry((await params).slug);
  if (!entry) notFound();
  const lang = resolveLang((await searchParams).lang);
  const hubCopy = compareHubCopy[lang];
  const homeUrl = `${SITE_ORIGIN}${lang === 'th' ? '/' : `/?lang=${lang}`}`;
  const hubUrl = `${SITE_ORIGIN}${lang === 'th' ? '/compare' : `/compare?lang=${lang}`}`;
  const pageUrl = `${SITE_ORIGIN}${detailPath(entry.slug, lang)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: entry.title[lang],
        description: entry.metaDescription[lang],
        url: pageUrl,
        primaryImageOfPage: { '@type': 'ImageObject', ...coverImage },
        dateModified: entry.updatedAt,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: hubCopy.eyebrow, item: hubUrl },
          { '@type': 'ListItem', position: 3, name: entry.h1[lang], item: pageUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: entry.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q[lang],
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a[lang],
          },
        })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <CompareDetailScreen initialLang={lang} entry={entry} />
    </>
  );
}
