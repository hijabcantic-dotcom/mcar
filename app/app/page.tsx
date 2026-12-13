import type { Metadata } from 'next';
import Crm from '../crm';
import { resolveLang, type LocalizedPageProps } from '../../lib/seo';

export const dynamic='force-dynamic';

const titles = { th: 'พื้นที่ทำงาน', en: 'Workspace', zh: '工作台' };

export async function generateMetadata({ searchParams }: LocalizedPageProps): Promise<Metadata> {
  const lang = resolveLang((await searchParams).lang);
  return { title: titles[lang], robots: { index: false, follow: false } };
}

export default function Page(){return <Crm/>;}
