import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'MCar Lead',description:'MCar Lead is a CRM for car dealerships to assign leads, follow up with customers, schedule test drives and reconcile lead statements.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
