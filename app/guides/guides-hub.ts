import { guideEntries, guidesHubCopy } from '../../lib/guides-data';
import { longGuidesRegistry, type LongGuideMeta } from '../../lib/long-guides-registry';
import type { Locale } from '../../lib/types';
import { localizedGuideHref } from './guides-paths';

export type GuideCard = {
  href: string;
  title: string;
  summary: string;
  tag: string;
  coverImage: string;
  coverFit?: LongGuideMeta['coverFit'];
  originalLang?: Locale;
};

// The visible cards and CollectionPage schema must have the same order and URLs.
export function getGuideCards(lang: Locale) {
  const longCard = (item: LongGuideMeta): GuideCard => ({
    href: `/guides/${item.slug}`,
    title: item.cardTitle[lang],
    summary: item.cardSummary[lang],
    coverImage: item.coverImage,
    coverFit: item.coverFit,
    originalLang: item.lang !== lang ? item.lang : undefined,
    tag: item.lang === lang ? item.tag[lang] : guidesHubCopy[lang].originalLanguage[item.lang],
  });

  const primary = [
    ...longGuidesRegistry.filter((item) => item.lang === lang).map(longCard),
    ...guideEntries.map((entry) => ({
      href: localizedGuideHref(`/guides/${entry.slug}`, lang),
      title: entry.title[lang],
      summary: entry.cardSummary[lang],
      coverImage: entry.coverImage,
      tag: entry.category[lang],
    })),
  ];
  const other = longGuidesRegistry
    .filter((item) => item.lang !== lang && !item.editions?.[lang])
    .map(longCard);
  return { primary, other };
}
