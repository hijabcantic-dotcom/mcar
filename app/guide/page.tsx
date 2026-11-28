import type {Metadata} from 'next';
import GuideScreen from './guide-screen';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Getting started · MCar Lead',description:'A practical guide for dealership managers and sales: sign in, capture, assign and follow up with leads.'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams;
 return <GuideScreen initialLang={q.lang==='zh'||q.lang==='th'?q.lang:'en'}/>;
}
