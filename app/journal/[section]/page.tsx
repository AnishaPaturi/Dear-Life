import {notFound,redirect} from 'next/navigation';
import {bySlug} from '@/lib/chapters';
export default async function Section({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!bySlug(section))notFound();redirect(`/journal/year/2027/${section}`);}
