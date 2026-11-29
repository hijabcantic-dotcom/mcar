import AccountScreen from '../../account-screen';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const q=await searchParams;return <AccountScreen mode="verify" initialLang={q.lang==='zh'||q.lang==='en'?q.lang:'th'}/>;}
