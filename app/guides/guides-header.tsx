'use client';

import type { Locale } from '../../lib/types';
import { SiteHeader, useSiteLanguage } from '../site-shared';

export default function GuidesHeader({ initialLang }: { initialLang: Locale }) {
  const { lang, change } = useSiteLanguage(initialLang, { syncMetadata: true });
  return <SiteHeader lang={lang} onChange={change} contentNav="guides" />;
}
