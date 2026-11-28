import type {Metadata} from 'next';
import PrivacyScreen from './privacy-screen';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Privacy Policy · MCar Lead',description:'How MCar Lead collects, uses, stores and shares account, Google sign-in and dealership data; access, correction and deletion requests.'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams;return <PrivacyScreen initialLang={q.lang==='zh'||q.lang==='th'?q.lang:'en'}/>;
}
