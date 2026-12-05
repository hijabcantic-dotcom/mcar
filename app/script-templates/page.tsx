import JsonLd from '../../components/json-ld';
import { buildPageMetadata, scriptTemplatesJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import ScriptTemplatesScreen from './script-templates-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('scriptTemplates', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={scriptTemplatesJsonLd(lang)} />
      <ScriptTemplatesScreen initialLang={lang} />
    </>
  );
}
