# Dear, Life — Production Integration Guide

## 1. Architecture Summary

The original Dear, Life repository (`AnishaPaturi/Dear-Life`) is a **Next.js 15 + React 19** application with **no server API routes**. All persistence, authentication, and realtime access run through the browser Supabase client (`@supabase/supabase-js`) backed by Row-Level Security (RLS).

The redesigned frontend runs on **Vite + React 19 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa`** with zero loss of backend functionality:

| Area | Original (Next.js) | Production Redesign (Vite) |
| --- | --- | --- |
| Supabase Client | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (fallback: `VITE_SUPABASE_ANON_KEY`) |
| Auth Gate | `components/auth/AuthGate.tsx` & `app/reset-password/page.tsx` | `src/store/AuthContext.tsx` + `src/components/auth/AuthView.tsx` + `AuthGate` in `src/App.tsx` |
| Local Persistence | `idb-keyval` | Account-scoped IndexedDB v2 (`dear-life-planner-db`) with `state`, `records`, and deduplicated `sync_queue` stores |
| Cloud Sync | Direct per-record `journal_records` upserts | Two-way sync engine (`src/lib/sync.ts`) with outbox retry/backoff, conflict protection, and Supabase Realtime |
| Media Storage | None (inline data URLs) | Private `dear-life-media` bucket (5 MB JPEG/PNG/WebP, owner-only folder RLS) with offline compressed fallback |
| Service Worker | Hand-written `public/sw.js` | Hardened `vite-plugin-pwa` / Workbox (`NetworkOnly` for Supabase/auth/API routes, disabled in dev by default) |

## 2. Database & Record Key Mapping

The existing authoritative table (`supabase/journal.sql`) is preserved untouched:

- `public.journal_records(user_id uuid, record_key text, payload jsonb, primary key(user_id, record_key))` with RLS `journal_owner` (`auth.uid() = user_id`).

### Redesign Workspace State
- Stored under `record_key = 'dearlife:redesign:v1'` (contains habits, habit logs, water logs, sleep logs, focus sessions, mood logs, journal entries/drafts, tasks, events, goals, vision items, books, life balance, achievements, dashboard layout, and settings).

### Restored Classic Chapter Trackers (`OriginalChaptersView`)
Uses the exact original `record_key`s (prefixed with `year:<year>:` when `year !== 2027`):
- `period-tracker:v1`
- `skincare:v1`
- `body-tracker:v1`
- `healthy-eating:v1`
- `income-planner:v1`
- `brain-dump:v1`
- `bucket-list:v1`
- `home-routine:v1`
- `fitness:exercised:v1`
- `nb:notes`, `nb:academics`, `nb:entertainment`

Legacy keys also preserved in Supabase without modification: `fitness:workouts:v1`, `mood-tracker:v1`, `sleep:v1`, `glowup:monthly:v1`, `trk:bookshelf`, and `planner:v1:<slug>:<period>`.

## 3. Additive SQL Migration & Rollback

Apply `supabase/migrations/20261221_dear_life_production.sql` in the **Supabase SQL Editor** (non-destructive, idempotent):

- Adds nullable/defaulted metadata columns on `public.journal_records`: `updated_at`, `client_updated_at`, `deleted_at`, `schema_version`, plus indexes and an `updated_at` trigger.
- Creates `public.profiles`, `public.push_subscriptions`, and `public.user_media` with owner-only RLS policies.
- Creates private Storage bucket `dear-life-media` (5 MB limit, `image/jpeg`, `image/png`, `image/webp`) with owner-folder policies.
- Adds `public.delete_my_account()` security-definer RPC so signed-in users can permanently delete their own account and data without exposing any service-role key.

> **Backward compatibility**: The sync engine gracefully falls back if `client_updated_at` or `public.profiles` has not yet been migrated.

### Rollback (if ever needed)
Because all changes are additive, existing app versions remain compatible. To remove newly added objects manually without touching existing `journal_records` payloads:
```sql
DROP FUNCTION IF EXISTS public.delete_my_account();
DROP TABLE IF EXISTS public.user_media;
DROP TABLE IF EXISTS public.push_subscriptions;
DROP TABLE IF EXISTS public.profiles;
```

## 4. Supabase Auth & Vercel Deployment Setup

1. **Vercel Environment Variables** (no service-role keys in frontend!):
   - `VITE_SUPABASE_URL` — existing Dear, Life Supabase project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` — existing publishable/anon key
   - Optional: `VITE_WEB_PUSH_PUBLIC_KEY` (only if deploying a separate push sender)
2. **Supabase Dashboard → Authentication → URL Configuration**:
   - Site URL: `https://dear-life-five.vercel.app`
   - Redirect URLs:
     - `https://dear-life-five.vercel.app/`
     - `https://dear-life-five.vercel.app/reset-password`
     - `http://localhost:3000/` (for local development)
     - `http://localhost:3000/reset-password`
3. **Supabase Dashboard → Database → Replication**:
   - Enable Realtime for `public.journal_records` so edits propagate live across open devices.
4. **Build & Output**:
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - SPA routing and cache headers are configured in `vercel.json`.

## 5. Known External Prerequisites & Feature Parity

| Capability | Status |
| --- | --- |
| Redesigned UI, illustrations, animations, crimson palette & Night theme | Complete |
| All 10 classic chapter trackers using original `record_key`s | Complete |
| Supabase Auth flows (sign up, sign in, sign out, email verify, forgot/reset password, account delete RPC) | Implemented — requires live Supabase env vars to test end-to-end |
| Account-scoped IndexedDB v2 + offline mutation queue + retry/backoff + Realtime sync | Implemented — requires live 2-session test with real Supabase project |
| Private media uploads (`dear-life-media`) + URL scheme validation | Implemented — requires running additive migration SQL |
| Background Web Push (closed tab / iOS home screen) | Schema ready (`public.push_subscriptions`); requires VAPID keypair + external server push sender |
| Physical iPhone Safari & Android Chrome PWA install / update check | Config hardened in `vite.config.ts` & `vercel.json`; requires physical device QA after Vercel deploy |
