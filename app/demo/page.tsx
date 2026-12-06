import { permanentRedirect } from 'next/navigation';
import { resolveLang, type LocalizedPageProps } from '../../lib/seo';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  permanentRedirect(`/pilot${lang === 'th' ? '' : `?lang=${lang}`}#preview`);
}
