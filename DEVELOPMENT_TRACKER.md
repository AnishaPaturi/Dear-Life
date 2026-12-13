# Dear Life, — Development Tracker (end of Stage 2)
✅ done & browser-tested · 🟡 partial · ⬜ pending · ⛔ blocked

## Verified by automated browser tests (Playwright/Chromium, production build): 36/36
Landing label & object routing, Open My Journal transition, contents routing, 30 steps cherries (fill/undo/+instance/persist),
30×8 glow-up matrix, 100 reading cherries, 100-spine bookshelf (title, finish, colour, +shelf), lamp theme + persistence,
notebook persistence, edit mode (add/lock/restore), and no page-level horizontal overflow at 360/390/768/1024px.
**Not yet tested:** real touch devices, Safari/Firefox, screen readers, Lighthouse/PWA install, offline mode, 1440px visual diff vs reference.

## Blockers / needs user input
| # | Item |
|---|---|
| B1 | ⛔ Original package (START_HERE.md, earlier spec) never arrived; the pasted "Final Master Development Prompt" is treated as the authority. |
| B2 | ⛔ The landing art is a **flattened** image. Ribbon sway, botanical sway, photo parallax, and replacing the baked portrait / "manifesting in 2027" lettering / removing baked-in pills **need layered artwork** (transparent PNG/SVG per element) or recreation. |
| B3 | ⛔ Original 8 reference pages exist only as a small collage; faithful recreation of pages 02–08 needs readable full-size images. |
| B4 | ⛔ PostgreSQL/Neon, auth, media storage, push, calendar/health/Booklynn APIs need credentials / chosen providers. |

## Landing page
✅ Full-bleed landscape art, aspect preserved, blurred-art environment fills wide screens · ✅ All 19 aspirations + 9 objects are the art's own pills as semantic buttons in artwork coordinates (aligned, keyboard-focusable, hover glow) · ✅ Typos in baked labels corrected by re-lettering ("self care", "financial freedom", "dream job", "healthy body & hair") · ✅ rename / re-route / add (draggable) aspirations, undo/redo, **functional layout lock**, restore original, persisted in IndexedDB · ✅ illustrated "Open My Journal" label is the control; GSAP cover-open, Esc/click skip, reduced-motion fade · ✅ flames, steam, sparkles, petals, 2027 shimmer
🟡 Mobile: pannable illustrated desk (labels readable, but needs in-board panning) · 🟡 remove *original* baked pills (only custom ones removable) · ⬜ portrait replacement, year lettering replacement, photo upload, stickers, rotate/resize/layers (B2) · ⬜ ribbon & botanical sway, photo parallax (B2) · ⬜ animation-intensity setting · ⬜ goals notebook showing real saved goals (needs Goals module)

## Contents spread
✅ Exact art, 12 clickable rows (title+row), page numbers, blush hover + underline, illustrated "← cover" tab · ✅ mobile single-page + turn-page · ⬜ true page-turn between spreads (currently a perspective fade)

## Design system / platform
✅ Exact CSS tokens from spec · ✅ **self-hosted fonts** (@fontsource) so builds never depend on Google · ✅ night theme (burgundy/espresso/gold) · ✅ lamp (drag cord / click / keyboard switch, persisted) 🟡 lamp art is simple · ✅ IndexedDB local-first · 🟡 PWA: manifest, icons, basic service worker (offline untested) · ⬜ CSS modules refactor, update prompt, push · ⬜ Postgres schema/migrations, auth, sync, media, export/backup, `.env.example`

## Journal modules
✅ Steps 10K (30 cherries) · ✅ 100-day reading (100 cherries, goal types) · ✅ Glow-up 30×8 (custom habits/targets/start date, undo) · ✅ Bookshelf (100 spines, title-in-spine, colour, details) · ✅ reusable "+" instances for each · ✅ per-chapter persistent writing page + checklist (all 12 chapters)
⬜ Daily "My Ideal Day" planner · ⬜ Monthly planner · ⬜ Wellness tracker page · ⬜ date-driven journal (annual→daily, timeline, diary) · ⬜ vision-board editor · ⬜ scrapbook · ⬜ finance (jars) · ⬜ career/projects · ⬜ travel · ⬜ family · ⬜ reading log/history · ⬜ focus room & timers · ⬜ handwriting canvas · ⬜ voice journaling · ⬜ reminders/rewards · ⬜ personalization studio · ⬜ search/favorites · ⬜ calendar/health adapters · ⬜ Booklynn

## Mobile responsiveness update
Implemented responsive cover overview with optional pannable enlargement and touch navigation, mobile contents index, stacked notebook cards, larger controls, scrollable habit matrix and bookshelf, mobile book picker and scrollable editor. Existing routes and IndexedDB keys retained. Dependency installation blocked by unavailable npm cache; build and browser/device verification pending. No authentication or new chapter functionality in this update.

## Dear Life authentication UI update
- Login, signup, password recovery screens and responsive stationery styling implemented; root opens login.
- Form validation and password visibility implemented. Explicit preview navigation preserves existing journal access.
- Supabase Auth, protected routes, user-isolated persistence, real recovery and verification remain pending. No fake account creation or password storage.
- Service worker restricted to public artwork; offline navigation needs later implementation.

## Supabase authentication update
Client auth, account-scoped journal cache, guarded journal routes and password recovery added. Live configuration, compilation, browser tests and cloud persistence pending.
