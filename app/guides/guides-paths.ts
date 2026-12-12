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
