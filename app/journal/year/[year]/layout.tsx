import {notFound} from 'next/navigation';
import YearProvider from '@/components/journey/YearProvider';
export default async function Layout({children,params}:{children:React.ReactNode;params:Promise<{year:string}>}){const {year}=await params;if(!/^\d{4}$/.test(year)||Number(year)<1900)notFound();return <YearProvider year={Number(year)}>{children}</YearProvider>;}
