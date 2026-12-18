import type { Metadata } from 'next';
import JsonLd from '../../components/json-ld';
import { guidesHubCopy } from '../../lib/guides-data';
import { SITE_ORIGIN, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import { guideAlternates, guideLanguageTags, localizedGuideHref } from './guides-paths';
import { getGuideCards } from './guides-hub';
import { GuidesHubScreen } from './guides-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps): Promise<Metadata> {
  const lang = resolveLang((await searchParams).lang);
  const copy = guidesHubCopy[lang];
  const alternates = guideAlternates('/guides', lang);
  return {
    title: copy.title,
    description: copy.description,
    alternates,
    openGraph: {
      title: `${copy.title} · MCar Lead`,
      description: copy.description,
      url: alternates.canonical,
      siteName: 'MCar Lead',
      type: 'website',
    },
  };
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const copy = guidesHubCopy[lang];
  const hubUrl = SITE_ORIGIN + localizedGuideHref('/guides', lang);
  const homeUrl = SITE_ORIGIN + localizedGuideHref('/', lang);

  const { primary, other } = getGuideCards(lang);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: copy.title,
        description: copy.description,
        url: hubUrl,
        inLanguage: guideLanguageTags[lang],
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: [...primary, ...other].map((card, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: card.title,
            url: SITE_ORIGIN + card.href,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: copy.eyebrow, item: hubUrl },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <GuidesHubScreen initialLang={lang} />
    </>
  );
}
