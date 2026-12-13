import type { Metadata } from 'next';
import AccountScreen from '../account-screen';
import { resolveLang } from '../../lib/seo';
import { workspaceCopy } from '../../lib/workspace-copy';

export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = resolveLang((await searchParams).lang);
  return {
    title: workspaceCopy[lang].invitedSetup,
    robots: { index: false, follow: false },
  };
}

export default async function Page({ searchParams }: Props) {
  const lang = resolveLang((await searchParams).lang);
  return <AccountScreen mode="register" initialLang={lang} />;
}
