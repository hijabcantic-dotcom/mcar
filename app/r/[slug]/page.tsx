import type {Metadata} from 'next';
import Capture from '../../capture';
export const metadata:Metadata={title:{absolute:'MCar Lead · Vehicle inquiry'},robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <Capture slug={slug}/>;}
