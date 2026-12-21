'use client';
import { ReadingProvider } from "@/components/Reading";
import {useEffect,useState, type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import {flushJournal} from '@/lib/db';
import {supabase} from '@/lib/supabase';
import type {Session} from '@supabase/supabase-js';
export default function AuthGate({children}:{children:ReactNode}) {
 const [sync,S]=useState('Checking cloud storage…'); useEffect(()=>{const f=(e:Event)=>S((e as CustomEvent<string>).detail);const retry=()=>void flushJournal();window.addEventListener('journal-sync',f);window.addEventListener('online',retry);const t=window.setInterval(retry,15000);return()=>{window.removeEventListener('journal-sync',f);window.removeEventListener('online',retry);clearInterval(t);};},[]);
 const router=useRouter(); const [session,setSession]=useState<Session|null>(null); const [ready,setReady]=useState(false);
 useEffect(()=>{if(!supabase){setReady(true);return;} const client=supabase; let active=true; const {data:{subscription}}=client.auth.onAuthStateChange((_event,s)=>{if(active){setSession(s);setReady(true);}}); return ()=>{active=false;subscription.unsubscribe();};},[]);
 useEffect(()=>{if(ready&&!session)router.replace('/login');},[ready,session,router]);
 if(!ready||!session)return <main className="auth-paper" role="status">{ready?'Returning to sign in…':'Opening your private journal…'}</main>;
 return <div key={session.user.id}><button className="account-signout" onClick={async()=>{const {error}=await supabase!.auth.signOut();if(error)alert(error.message);else router.replace('/login');}}>Sign out</button><div role="status" className="cloud-status">{sync}</div><ReadingProvider owner={session.user.id}>{children}</ReadingProvider></div>;
}
