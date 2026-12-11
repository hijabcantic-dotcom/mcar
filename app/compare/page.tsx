import type { Metadata } from 'next';
import JsonLd from '../../components/json-ld';
import { compareEntries, compareHubCopy } from '../../lib/compare-data';
import { SITE_ORIGIN, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import type { Locale } from '../../lib/types';
import { CompareHubScreen } from './compare-screen';

export const dynamic = 'force-dynamic';

function hubPath(lang: Locale) {
  return lang === 'th' ? '/compare' : `/compare?lang=${lang}`;
}

export async function generateMetadata({ searchParams }: LocalizedPageProps): Promise<Metadata> {
  const lang = resolveLang((await searchParams).lang);
  const copy = compareHubCopy[lang];
  const canonical = hubPath(lang);
  return {
    title: copy.title,
    description: copy.description,
    alternates: {
      canonical,
      languages: {
        th: '/compare',
        en: '/compare?lang=en',
        'zh-Hans': '/compare?lang=zh',
        'x-default': '/compare',
      },
    },
    openGraph: {
      title: `${copy.title} · MCar Lead`,
      description: copy.description,
      url: canonical,
      siteName: 'MCar Lead',
      type: 'website',
    },
  };
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const copy = compareHubCopy[lang];
  const query = lang === 'th' ? '' : `?lang=${lang}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: copy.title,
        description: copy.description,
        url: `${SITE_ORIGIN}${hubPath(lang)}`,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: compareEntries.map((entry, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: entry.h1[lang],
            url: `${SITE_ORIGIN}/compare/${entry.slug}${query}`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: `${SITE_ORIGIN}${lang === 'th' ? '/' : `/?lang=${lang}`}` },
          { '@type': 'ListItem', position: 2, name: copy.eyebrow, item: `${SITE_ORIGIN}${hubPath(lang)}` },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <CompareHubScreen initialLang={lang} />
    </>
  );
}
