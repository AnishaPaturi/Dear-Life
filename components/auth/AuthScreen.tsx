"use client";
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';
import { motion } from 'motion/react';
type Mode = 'login' | 'signup' | 'recovery';
export default function AuthScreen({mode}: {mode: Mode}) {
 const signup = mode === 'signup', recovery = mode === 'recovery';
 const [visible, setVisible] = useState(false);
 const [password, setPassword] = useState('');
 const [confirm, setConfirm] = useState('');
 const [message, setMessage] = useState('');
 const router=useRouter(); const [busy,setBusy]=useState(false);
 async function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault(); if(busy)return;
  if (signup && password !== confirm) { setMessage('Your passwords do not match. Please try again.'); return; }
  if(!supabase){setMessage('Supabase is not configured. Add your project URL and publishable key to .env.local.');return;}
  const form=new FormData(e.currentTarget); const email=String(form.get('email')).trim();
  setBusy(true);setMessage('');
  try {
   if(recovery){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/reset-password'});if(error)throw error;setMessage('If an account exists, check your email for a reset link.');}
   else if(signup){const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:String(form.get('name')).trim()},emailRedirectTo:location.origin+'/manifesting'}});if(error)throw error;if(data.session)router.replace('/journey');else setMessage('Check your email to confirm your account, then sign in.');}
   else {const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;router.replace('/journey');}
  }catch(err){setMessage(err instanceof Error?err.message:'Unable to connect. Please try again.');}finally{setBusy(false);}
 }
 return <main className="auth-world">
  <aside className="auth-art" aria-label="Illustrated Dear Life journal cover"><div className="auth-art-caption"><span>Dear Life,</span><p>Here’s to becoming, blooming and beginning again.</p></div></aside>
  <section className="auth-paper">
   <motion.div className="auth-sheet" initial={false} animate={{opacity:1,y:0}} transition={{duration:.45}}>
    <div className="auth-ribbon" aria-hidden="true">♡</div>
    <svg className="auth-cherries" viewBox="0 0 90 70" aria-hidden="true"><path d="M28 40 Q27 12 49 9 M62 42 Q64 19 49 9" fill="none" stroke="#5B7334" strokeWidth="3"/><path d="M49 10 Q70 -3 82 13 Q65 25 49 10" fill="#5B7334"/><circle cx="27" cy="48" r="16" fill="#9E1B24"/><circle cx="62" cy="50" r="16" fill="#C8323B"/><path d="M17 43 Q19 35 26 35 M52 45 Q54 37 61 37" stroke="#F9ECEB" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>
    <p className="auth-brand">DEAR LIFE,</p>
    <h1>{signup ? 'A beautiful beginning' : recovery ? 'A fresh start' : 'Welcome back, darling'}</h1>
    <p className="auth-subtitle">{signup ? 'Your story starts here.' : recovery ? 'Let’s find your way back to your journal.' : 'Your little world awaits.'}</p>
    <form onSubmit={submit} className="auth-form">
     {signup && <label>Your name<input name="name" autoComplete="name" placeholder="Your name" required maxLength={100}/></label>}
     <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
     {!recovery && <label>Password<span className="auth-password"><input name="password" type={visible?'text':'password'} autoComplete={signup?'new-password':'current-password'} placeholder={signup?'At least 8 characters':'Your password'} required minLength={signup?8:undefined} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'} aria-pressed={visible}>{visible?'Hide':'Show'}</button></span></label>}
     {signup && <label>Confirm password<input name="confirm" type={visible?'text':'password'} autoComplete="new-password" required minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
     {!signup && !recovery && <Link className="auth-forgot" href="/forgot-password">Forgot password?</Link>}
     <button className="auth-submit" type="submit" disabled={busy||!supabase}>{busy?'Please wait…':signup?'Begin My Story':recovery?'Send Reset Link':'Open My Journal'} <span aria-hidden="true">♡</span></button>
     {message && <p role="status" className="auth-message">{message}</p>}
    </form>
    <p className="auth-switch">{signup?'Already have an account?':recovery?'Remember your password?':'New to Dear Life,?'} <Link href={signup||recovery?'/login':'/signup'}>{signup||recovery?'Sign in':'Create an account'}</Link></p>
    {!supabase && <p className="auth-message">Supabase setup required. See README-SUPABASE.md.</p>}
   </motion.div>
  </section>
 </main>;
}
