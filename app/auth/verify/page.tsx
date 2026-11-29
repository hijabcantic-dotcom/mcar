import type { Metadata } from 'next';
import AccountScreen from '../../account-screen';
export const dynamic='force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const q=await searchParams;return <AccountScreen mode="verify" initialLang={q.lang==='zh'||q.lang==='en'?q.lang:'th'}/>;}
