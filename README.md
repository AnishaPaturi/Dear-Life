# Dear Life, — My Little Life Journal
Project root = this folder (contains `package.json`).
```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
```
No external services are needed: data lives in IndexedDB; fonts are bundled. Deploy to Vercel/Railway (`npm run build`, `npm start`).
- Landing art: `public/art/landing.jpg`; label/object hotspots (artwork-space coordinates): `lib/landing-art.ts`
- Contents art: `public/art/contents.jpg`; rows: `lib/chapters.ts`
- Tokens & components: `app/globals.css`; trackers: `components/trackers/*`
- Cover personalization: click the faint ✎ tab on the left edge.
See `DEVELOPMENT_TRACKER.md` for status and blockers.

## Authentication screen preview
The root redirects to `/login`. `/signup` and `/forgot-password` are available. These are UI previews with form validation only; no credentials are stored or transmitted. Use the explicit preview link to open `/manifesting`. Journal routes remain public and local data is not account-isolated until Supabase Auth and per-user storage are implemented. Do not deploy as a private multi-user journal yet. The service worker now caches artwork only to avoid caching authentication or private route responses; full offline navigation is pending.
