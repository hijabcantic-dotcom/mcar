import Landing from './landing';
import {redirect} from 'next/navigation';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const q=await searchParams;if(q.join||q.invite){const params=new URLSearchParams();for(const key of ['join','invite','lang'])if(typeof q[key]==='string')params.set(key,q[key]);redirect('/app?'+params.toString());}return <Landing initialLang={q.lang==='zh'||q.lang==='en'?q.lang:'th'}/>;}
