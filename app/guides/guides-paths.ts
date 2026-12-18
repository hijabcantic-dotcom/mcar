import type { LongGuideMeta } from '../../lib/long-guides-registry';
import type { Locale } from '../../lib/types';

export const guideLanguageTags = { th: 'th', en: 'en', zh: 'zh-Hans' } as const;

export function localizedGuideHref(href: string, lang: Locale) {
  if (lang === 'th') return href;
  const [path, fragment] = href.split('#');
  return `${path}?lang=${lang}${fragment ? `#${fragment}` : ''}`;
}

export function guideAlternates(path: string, lang: Locale) {
  return {
    canonical: localizedGuideHref(path, lang),
    languages: {
      th: path,
      en: localizedGuideHref(path, 'en'),
      'zh-Hans': localizedGuideHref(path, 'zh'),
      'x-default': path,
    },
  };
}

export const guideLanguageNames = { th: 'ภาษาไทย', en: 'English', zh: '简体中文' } as const;
export const guideLocales = ['th', 'en', 'zh'] as const;

export function longGuideLanguages(item: LongGuideMeta, origin = '') {
  const languages: Record<string, string> = {};
  for (const locale of guideLocales) {
    const slug = locale === item.lang ? item.slug : item.editions?.[locale];
    if (slug) languages[guideLanguageTags[locale]] = `${origin}/guides/${slug}`;
  }
  languages['x-default'] = languages.th ?? languages[guideLanguageTags[item.lang]];
  return languages;
}
