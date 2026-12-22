# Deployment Guide (`DEPLOYMENT.md`)

## Supabase
1. Apply migrations in order: `supabase db push` (includes `20261222_unified_dear_life_kitty_bites.sql`).
2. Deploy Edge Functions: `supabase functions deploy gemini-nutrition integration-link integration-events integration-connections`.
3. Set server-side secrets: `supabase secrets set GEMINI_API_KEY=... BOOKLYNN_WEBHOOK_SECRET=...`.

## Vercel
1. Framework: Vite, Build Command: `npm run build`, Output Directory: `dist`.
2. Public env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_WEB_PUSH_PUBLIC_KEY`.
