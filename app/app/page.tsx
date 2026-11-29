import type { Metadata } from 'next';
import Crm from '../crm';
export const dynamic='force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function Page(){return <Crm/>;}
