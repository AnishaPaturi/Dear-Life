import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.0';
import { getCorsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  const headers = getCorsHeaders(req);
  const origin = req.headers.get('Origin');
  if (origin && ['https://dear-life-five.vercel.app','capacitor://localhost','https://localhost','http://localhost','http://localhost:5173'].includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  const reply = (body: unknown, status = 200) => Response.json(body, {status, headers});
  if (req.method === 'OPTIONS') return new Response(null,{headers});
  if (req.method !== 'POST') return reply({error:'Method not allowed'},405);
  try {
    const auth = req.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) return reply({error:'Unauthorized'},401);
    const client = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}}});
    const {data,error} = await client.auth.getUser();
    if (error || !data.user || data.user.is_anonymous) return reply({error:'Unauthorized'},401);
    if (Deno.env.get('FITNESS_AI_ENABLED') !== 'true') return reply({error:'AI unavailable',fallbackRequired:true},503);
    const raw = await req.text();
    if (raw.length > 4096) return reply({error:'Request too large'},413);
    const body = JSON.parse(raw);
    const plan = body?.plan;
    const types = ['rest','walk','run','strength','yoga','cycling','hiit','stretch','swim'];
    if (!Array.isArray(plan) || plan.length !== 7 || new Set(plan.map(d=>d?.dayIndex)).size !== 7 || plan.some(d=>!d || !Number.isInteger(d.dayIndex) || d.dayIndex<0 || d.dayIndex>6 || !types.includes(d.type) || !Number.isInteger(d.targetMinutes) || (d.type==='rest'?d.targetMinutes!==0:d.targetMinutes<5||d.targetMinutes>60))) return reply({error:'Invalid plan'},400);
    const baseline = plan.map(d=>({dayIndex:d.dayIndex,type:d.type,targetMinutes:d.targetMinutes}));
    const key = Deno.env.get('GEMINI_API_KEY');
    if (!key) return reply({error:'AI unavailable',fallbackRequired:true},503);
    const quota = await client.rpc('reserve_fitness_ai_request');
    if (quota.error) return reply({error:'AI quota unavailable',fallbackRequired:true},503);
    if (quota.data !== true) return reply({error:'AI request limit reached',fallbackRequired:true},429);
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(15000),body:JSON.stringify({systemInstruction:{parts:[{text:'Review this general activity schedule conservatively. Return JSON array of seven objects with dayIndex and targetMinutes. Keep rest at zero, never increase duration, and keep active sessions at least five minutes. Leave durations unchanged unless shortening is warranted. No medical advice.'}]},contents:[{parts:[{text:JSON.stringify(baseline)}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:512,temperature:0.1}})});
    if (!res.ok) return reply({error:'AI unavailable',fallbackRequired:true},502);
    const result = await res.json();
    const suggestion = JSON.parse(result.candidates?.[0]?.content?.parts?.find((p:{text?:string})=>p.text)?.text ?? 'null');
    if (!Array.isArray(suggestion) || suggestion.length!==7 || new Set(suggestion.map(d=>d?.dayIndex)).size!==7 || suggestion.some(d=>{const b=baseline.find(x=>x.dayIndex===d?.dayIndex);return !b || !Number.isInteger(d.targetMinutes) || (b.type==='rest'?d.targetMinutes!==0:d.targetMinutes<5||d.targetMinutes>b.targetMinutes);})) return reply({error:'Invalid AI response',fallbackRequired:true},502);
    return reply({plan:suggestion.map(d=>({dayIndex:d.dayIndex,targetMinutes:d.targetMinutes}))});
  } catch {
    return reply({error:'Fitness AI unavailable',fallbackRequired:true},503);
  }
});
