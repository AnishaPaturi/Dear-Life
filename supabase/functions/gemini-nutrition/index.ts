// Supabase Edge Function: gemini-nutrition
// Securely proxies AI nutrition parsing, meal suggestions, and food image recognition
// using GEMINI_API_KEY stored exclusively in Supabase server-side secrets.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/cors.ts';

interface NutritionAIRequest {
  action: 'parse_meal' | 'suggest_meal' | 'analyze_image' | 'chat';
  prompt?: string;
  imageBase64?: string;
  mimeType?: string;
  dietaryPreferences?: Record<string, unknown>;
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  const origin = req.headers.get('Origin');
  if (origin && (['https://dear-life-five.vercel.app','http://localhost:3000','http://127.0.0.1:4187','http://localhost:5173','http://localhost','https://localhost','capacitor://localhost'].includes(origin))) {
    corsHeaders['Access-Control-Allow-Origin'] = origin;
  }
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') return new Response(null, { status: 405, headers: corsHeaders });
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY is not configured on the server.',
          fallbackRequired: true,
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const body = await req.json().catch(() => null) as NutritionAIRequest | null;
    if (!body || !['parse_meal','analyze_image','chat','suggest_meal'].includes(body.action) ||
        typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 2000 ||
        (body.action === 'analyze_image' && !body.imageBase64) ||
        (body.imageBase64 != null && (typeof body.imageBase64 !== 'string' ||
          body.imageBase64.length > 4000000 || !['image/jpeg','image/png','image/webp'].includes(body.mimeType ?? '')))) {
      return Response.json({ error: 'Invalid meal request' }, { status: 400, headers: corsHeaders });
    }
    const systemInstruction =
      'You are Kitty, the warm, supportive nutrition assistant inside Dear, Life. ' +
      'Always mark nutritional estimates as AI-estimated, never laboratory-verified. ' +
      'Give a concise plain-language estimate of calories, protein, fat and carbs for the described meal or photo. State portion assumptions.';

    const meal = body.action === 'parse_meal' || body.action === 'analyze_image';
    const schema = {
      type: 'OBJECT',
      properties: {
        text: { type: 'STRING', description: 'Concise description with portion assumptions or clarification question' },
        identified: { type: 'BOOLEAN', description: 'True only for identifiable meals with an estimable portion' },
        name: { type: 'STRING' },
        calories: { type: 'NUMBER' }, proteinG: { type: 'NUMBER' },
        carbsG: { type: 'NUMBER' }, fatG: { type: 'NUMBER' },
      },
      required: ['text','identified','name','calories','proteinG','carbsG','fatG'],
    };
    const parts: Array<Record<string, unknown>> = [];
    if (body.prompt) {
      parts.push({ text: body.prompt });
    }
    if (body.imageBase64 && body.mimeType) {
      parts.push({
        inlineData: {
          mimeType: body.mimeType,
          data: body.imageBase64,
        },
      });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            ...(meal ? {responseMimeType: 'application/json', responseSchema: schema} : {}),
            temperature: 0.3,
            maxOutputTokens: 1024,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      console.warn("Gemini request failed", geminiRes.status);
      return new Response(
        JSON.stringify({ error: 'Gemini API error', fallbackRequired: true }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await geminiRes.json();
    const raw = data?.candidates?.[0]?.content?.parts?.find((part: {text?: string}) => part.text)?.text;
    if (!raw) return Response.json({error:'No estimate returned'}, {status:502, headers:corsHeaders});
    const parsed = meal ? JSON.parse(raw) : null;
    const text = meal ? parsed.text : raw;
    const estimate = parsed?.identified === true ? parsed : undefined;

    return new Response(
      JSON.stringify({
        text,
        estimate,
        sourceType: 'ai_estimated',
        disclaimer: 'Nutritional values are AI-estimated and should be reviewed before saving.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Nutrition service unavailable' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
