import type { Metadata } from 'next';
import JsonLd from '../../components/json-ld';
import { excelMigrationCopy } from '../../lib/excel-migration-copy';
import { resolveLang, SITE_ORIGIN, siteOrganization, type LocalizedPageProps } from '../../lib/seo';
import { getPublicPageContacts } from '../../lib/site-config';
import ExcelMigrationScreen from './excel-migration-screen';

export const dynamic = 'force-dynamic';

const path = '/excel-migration';
const paths = { th: path, en: path + '?lang=en', zh: path + '?lang=zh' };

export async function generateMetadata({ searchParams }: LocalizedPageProps): Promise<Metadata> {
  const lang = resolveLang((await searchParams).lang);
  const { title, description } = excelMigrationCopy[lang];
  return {
    title, description,
    alternates: {
      canonical: paths[lang],
      languages: { th: path, en: paths.en, 'zh-Hans': paths.zh, 'x-default': path },
    },
    openGraph: { title, description, url: paths[lang], siteName: 'MCar Lead', type: 'website' },
  };
}

export default async function Page({ searchParams }: LocalizedPageProps) {
  const lang = resolveLang((await searchParams).lang);
  const { supportEmail, lineUrl } = getPublicPageContacts();
  const { title, description } = excelMigrationCopy[lang];
  const url = SITE_ORIGIN + paths[lang];
  const home = SITE_ORIGIN + (lang === 'th' ? '/' : '/?lang=' + lang);
  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Service', name: title, description, url, provider: siteOrganization,
            offers: { '@type': 'Offer', price: 0, priceCurrency: 'THB' },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'MCar Lead', item: home },
              { '@type': 'ListItem', position: 2, name: title, item: url },
            ],
          },
        ],
      }} />
      <ExcelMigrationScreen initialLang={lang} lineUrl={lineUrl} supportEmail={supportEmail} />
    </>
  );
}
