import JsonLd from '../../components/json-ld';
import { buildPageMetadata, pdpaTemplateJsonLd, resolveLang, type LocalizedPageProps } from '../../lib/seo';
import PdpaTemplateScreen from './pdpa-template-screen';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: LocalizedPageProps) {
  return buildPageMetadata('pdpaTemplate', resolveLang((await searchParams).lang));
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  return (
    <>
      <JsonLd data={pdpaTemplateJsonLd(lang)} />
      <PdpaTemplateScreen initialLang={lang} />
    </>
  );
}
