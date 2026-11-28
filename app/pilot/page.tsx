import type {Metadata} from 'next';
import PilotRecruitment from './recruitment';
import '../recruitment.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Dealer Pilot · MCar Lead',description:'A 45-day free pilot for car dealerships in Thailand. Apply to try enquiry assignment, mobile follow-up and test drive scheduling.'};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams;return <PilotRecruitment initialLang={q.lang==='zh'||q.lang==='th'?q.lang:'en'}/>;
}
