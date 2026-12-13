<div align="center">
  <img src="public/icons/icon-192.png" width="100" alt="Dear Life app icon" />

# Dear Life,
### My Little Life Journal

*A little space for planning, growing, remembering and becoming.*

![Version](https://img.shields.io/badge/version-0.1.0-9E1B24) ![Next.js](https://img.shields.io/badge/Next.js-15-black) ![React](https://img.shields.io/badge/React-19-149ECA) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6) ![Supabase](https://img.shields.io/badge/backend-Supabase-3ECF8E) ![Platform](https://img.shields.io/badge/platform-Web%20%7C%20PWA-9E1B24)

[Open Dear Life](https://dear-life-five.vercel.app/) · [Source repository](https://github.com/AnishaPaturi/Dear-Life)
</div>

## Overview

Dear Life is a personal, illustrated lifelong journal and planner that brings everyday organization, wellness, reflection, finances and personal growth into one digital stationery experience. Rather than starting a new application every January, users can revisit separate yearly journals beginning in 2027, with date-specific and recurring planner records.

The application combines editable illustrated pages, interactive trackers and a book-inspired navigation experience with account-based Supabase persistence. It is a responsive web application with Progressive Web App (PWA) installation support, not a native iOS or Android binary.

## Table of contents

- [Project status](#project-status)
- [Key features](#key-features)
- [Screenshots and demo](#screenshots-and-demo)
- [Supported platforms](#supported-platforms)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Design system](#design-system)
- [User flows](#user-flows)
- [Project structure](#project-structure)
- [Database architecture](#database-architecture)
- [API documentation](#api-documentation)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Production build](#production-build)
- [Deployment](#deployment)
- [CI/CD pipeline](#cicd-pipeline)
- [Security and privacy](#security-and-privacy)
- [Performance and scalability](#performance-and-scalability)
- [Monitoring and logging](#monitoring-and-logging)
- [Backup and recovery](#backup-and-recovery)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Version history](#version-history)
- [Contributing](#contributing)
- [License](#license)
- [Authors and acknowledgements](#authors-and-acknowledgements)
- [Contact and support](#contact-and-support)

## Project status

Version `0.1.0` (package metadata). Active development. The owner has reported a Vercel deployment, execution of the Supabase schema and addition of environment variables. Production authentication, redeployment with those variables, and cross-device data recovery still require confirmation.

| Capability | Implemented in source | Current release tested | Production verified |
|---|---|---|---|
| 20 chapter navigation | Yes | Pending regression | Pending |
| Illustrated planners and trackers | Yes | Pending regression | Pending |
| Year-specific journals | Yes | Pending regression | Pending |
| Email/password authentication | Yes | Pending | Pending |
| Supabase journal persistence | Yes | Pending | Pending |
| Local cache and queued writes | Yes | Pending | Pending |
| Cross-device reload | Designed and implemented | Pending | Pending |
| Day/night theme | Yes | Pending regression | Pending |
| PWA manifest and artwork cache | Yes | Pending device test | Pending |
| Web hosting | Configured by owner | Not independently audited | URL supplied by owner |

No passing CI, coverage percentage, security certification or performance benchmark is claimed.

## Key features

### The 20 chapters

| # | Chapter | Purpose |
|---|---|---|
| 1 | Annual Planner | Year overview and planning |
| 2 | Monthly Planner | Monthly priorities and plans |
| 3 | Weekly Planner | Week-by-week organization |
| 4 | Daily Life | Date-specific daily planning |
| 5 | Goals & Resolutions | Personal goals and resolutions |
| 6 | Vision Board | Aspirations and vision planning |
| 7 | Health & Fitness | Monthly fitness and workout tracking |
| 8 | Period Tracker | Cycle tracking and date-specific logs |
| 9 | Glow-Up Rituals | Personal care and habit tracking |
| 10 | Skincare Tracker | Skincare routines and progress |
| 11 | Sleep Tracker | Sleep habits and records |
| 12 | Healthy Eating Tracker | Food and healthy eating habits |
| 13 | Entertainment | Reading and customizable bookshelf |
| 14 | Body Tracker | Body-related measurements and progress |
| 15 | Bucket List | Experiences and aspirations |
| 16 | Income Planner | Income and financial planning |
| 17 | Psychology Lessons | Psychology learning notes |
| 18 | Notes & Thoughts | Brain dump and personal reflection |
| 19 | Mood Tracker | Monthly colour-coded mood records |
| 20 | Home & Routine | Weekly routines and daily home tasks |

Additional capabilities include interactive writing regions, editable notes, individual tracker toggles, year selection, animated navigation, customizable bookshelf entries, and account-scoped journal records. The chapter registry in `lib/chapters.ts` is authoritative; legacy internal slugs are retained for compatibility.

## Screenshots and demo

**Live application:** https://dear-life-five.vercel.app/

The following are bundled design artwork previews, not screenshots of a verified production session.

| Journal cover / landing | Monthly planner | Mood tracker |
|---|---|---|
| <img src="public/art/landing-mobile.webp" width="220" alt="Illustrated landing artwork" /> | <img src="public/art/planners/monthly.webp" width="220" alt="Monthly planner artwork" /> | <img src="public/art/mood-tracker.webp" width="220" alt="Mood tracker artwork" /> |

Add current desktop and mobile screenshots using synthetic journal data after production validation. Never publish personal entries or authentication information.

## Supported platforms

| Platform | Access | Status |
|---|---|---|
| Windows / macOS / Linux | Modern desktop browser | Responsive web target; regression pending |
| iPhone / iPad | Safari; Add to Home Screen | PWA target; device validation pending |
| Android | Chrome or compatible browser; install if offered | PWA target; device validation pending |
| Native App Store / Play Store | Native binary | Not provided |
| Fully offline use | Without network | Not guaranteed; artwork cache and pending writes only |

On iPhone, open the HTTPS deployment in Safari, tap Share, choose **Add to Home Screen**, then Add. On Android, use the browser's Install app or Add to Home screen option when available.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 App Router, React 19, TypeScript 5 |
| Styling | Custom CSS, responsive illustrated layouts |
| Animation | Motion 11, GSAP 3 |
| Fonts | Fontsource: Fraunces, Cormorant Garamond, Plus Jakarta Sans |
| Authentication and data API | Supabase JS 2.49.4, Supabase Auth and PostgREST |
| Database | Supabase PostgreSQL, JSONB, row-level security |
| Local persistence | IndexedDB via idb-keyval |
| PWA | Web app manifest and service worker |
| Hosting / source control | Vercel / GitHub |

There is no separate custom backend server, Railway deployment or Neon database required for Dear Life.

## System architecture

```mermaid
flowchart TD
    G[GitHub repository] --> V[Vercel Next.js deployment]
    V --> C[Browser or installed PWA]
    C --> A[Supabase Auth]
    A -->|Session and access token| C
    C <-->|Read and write| I[IndexedDB cache and pending queue]
    C <-->|HTTPS authenticated select and upsert| P[Supabase Data API]
    P --> R[PostgreSQL row-level security]
    R --> D[(journal_records)]
    C --> S[Service worker: public artwork cache]
```

### Data flow and storage strategy

1. A signed-in user opens a journal chapter for a selected year.
2. The shared `usePersisted` hook resolves the account and record key and reads local cached data and the cloud record.
3. A clean local cache is replaced by the cloud payload when available. A pending local edit takes precedence.
4. Editing updates UI state, writes to IndexedDB and creates a pending upload record.
5. The queue upserts the payload into Supabase using the authenticated account ID and record key.
6. Failed uploads remain pending; the authentication gate retries periodically and on reconnect while signed in.
7. Another device reads the saved cloud record when opening the corresponding page.

Existing account-scoped local records migrate on opening their page/year if the cloud record does not exist. This is not a bulk migration. Supabase is the intended durable store for journal records; local storage is still used. Concurrent edits use last successful upload, not field-level merge. Theme and the legacy cover-storage helper are device-local; cloud media storage and Realtime subscriptions are not established by this release.

### Architectural decisions

Supabase avoids maintaining a separate API server and provides authentication, relational storage and database-enforced ownership. JSONB accommodates heterogeneous planner records without a table per chapter. IndexedDB supports local responsiveness and retryable writes. Vercel hosts the Next.js application and enables Git-based deployments. These choices favor a small personal application; stronger conflict resolution, migrations and observability may be needed as usage grows.

## Design system

**Coquette Cherry Editorial** — warm stationery, cherry-red ink, soft blush, illustrated paper and book-inspired interactions.

| Token | Colour | Role |
|---|---|---|
| `--bg-canvas` | `#FDFBF9` | Warm ivory background |
| `--bg-card` | `#FFFFFF` | Card surfaces |
| `--bg-tint` | `#F9ECEB` | Blush surfaces |
| `--brand-primary` | `#9E1B24` | Cherry ink and primary actions |
| `--brand-deep` | `#7A1219` | Deep crimson |
| `--brand-accent` | `#C8323B` | Accent red |
| `--accent-leaf` | `#5B7334` | Leaf green |
| `--text-primary` | `#3A1518` | Main text |
| `--gold` | `#C9A24B` | Focus and decorative accents |

Fraunces is the display face, Cormorant Garamond the editorial/script-like accent, and Plus Jakarta Sans the UI face. Night mode uses burgundy, espresso and antique gold rather than simple colour inversion. Source of truth: `app/globals.css`.

Preserve artwork proportions and align interactive regions with the illustrations. Provide visible focus, accessible control names, keyboard interaction, sufficient contrast and reduced-motion alternatives. These are design requirements; WCAG compliance has not been audited. Avoid browser-dependent initial rendering in server-rendered components to preserve hydration consistency.

## User flows

```mermaid
flowchart TD
    A[Open Dear Life] --> B{Authenticated?}
    B -->|No| C[Login or sign up]
    C --> D[Email confirmation or password recovery if needed]
    D --> B
    B -->|Yes| E[Journal journey and year selection]
    E --> F[Contents and chapter selection]
    F --> G[Select date or period and edit]
    G --> H[Local save and cloud upload]
    H --> I[Reopen on same or another device]
```

Authentication routes include `/login`, `/signup`, `/forgot-password` and `/reset-password`. Journal routes include `/journal`, `/journal/[section]`, `/journal/year/[year]` and `/journal/year/[year]/[section]`. Landing and journey routes include `/manifesting` and `/journey`.

## Project structure

```text
Dear-Life/
├── app/                     # Next.js routes, layouts, global styles
│   ├── journal/             # Chapter and year-specific routes
│   ├── login/               # Authentication
│   ├── signup/
│   ├── forgot-password/
│   ├── reset-password/
│   ├── journey/
│   └── manifesting/
├── components/
│   ├── auth/                # AuthScreen and AuthGate
│   ├── journal/             # Illustrated planners and chapter views
│   ├── trackers/            # Bookshelf, cherry and glow-up trackers
│   ├── landing/             # Landing scene and overlays
│   ├── journey/             # Year navigation
│   ├── contents/            # Contents navigation
│   └── scene/               # Scene rendering
├── lib/
│   ├── chapters.ts          # 20-chapter registry
│   ├── db.ts                # Account/year persistence and upload queue
│   ├── supabase.ts          # Supabase client configuration
│   ├── journal-year.tsx     # Selected journal year context
│   └── planner-fields.json  # Illustrated planner field geometry
├── public/
│   ├── art/                 # Planner and scene artwork
│   ├── cover/               # Cover assets
│   ├── icons/               # PWA icons
│   ├── manifest.webmanifest
│   └── sw.js                # Public asset cache
├── supabase/journal.sql     # Database schema and RLS policy
├── .env.example
├── package.json
└── README.md
```

## Database architecture

```mermaid
erDiagram
    AUTH_USERS ||--o{ JOURNAL_RECORDS : owns
    AUTH_USERS {
        uuid id PK
    }
    JOURNAL_RECORDS {
        uuid user_id PK,FK
        text record_key PK
        jsonb payload
    }
```

`auth.users` is managed by Supabase Auth. `public.journal_records` has a composite primary key `(user_id, record_key)` and a cascading foreign key to `auth.users.id`. The JSONB payload contains chapter-specific data. The `journal_owner` RLS policy restricts all authenticated CRUD operations to rows where `auth.uid() = user_id`; anonymous access is revoked.

The persistence layer uses original record keys for 2027 and `year:<year>:<key>` for later years. IndexedDB keys include the account ID; pending entries use a separate `pending:` prefix. No seed data is required for personal journal use. No dedicated tables for individual chapters are required by this schema.

## API documentation

The browser uses the Supabase SDK, not custom Next.js REST endpoints. The Supabase project URL is the base URL. Requests use the public publishable key and, for protected records, the signed-in user's access token.

| Operation | SDK / API |
|---|---|
| Sign up | `supabase.auth.signUp()` |
| Sign in | `supabase.auth.signInWithPassword()` |
| Session | `supabase.auth.getSession()` |
| Password recovery | `supabase.auth.resetPasswordForEmail()` |
| Sign out | `supabase.auth.signOut()` |
| Read journal record | `GET /rest/v1/journal_records` via `.select()` |
| Save journal record | `POST /rest/v1/journal_records` via `.upsert()` |

Illustrative record write (not real user data):

```ts
const { error } = await supabase.from('journal_records').upsert(
  { user_id: user.id, record_key: recordKey, payload: journalValue },
  { onConflict: 'user_id,record_key' }
);
if (error) throw error;
```

A read selects `payload` filtered by `user_id` and `record_key` with `.maybeSingle()`. The payload shape varies by chapter; the example is not a universal chapter schema. RLS remains authoritative even if a client modifies its filters. See [Supabase JavaScript reference](https://supabase.com/docs/reference/javascript/introduction).

## Getting started

### Prerequisites

- Git, Node.js (22 LTS recommended for this release), npm and a modern browser.
- Access to the GitHub repository and a Supabase project.
- Vercel account for hosted deployment (optional for local development).

### Installation

```bash
git clone https://github.com/AnishaPaturi/Dear-Life.git
cd Dear-Life
npm install
```

Use `npm install` initially because the supplied lockfile may predate the Supabase dependency. Review and commit the updated lockfile before adopting `npm ci` in CI.

### Environment variables

Copy `.env.example` to `.env.local` (`copy .env.example .env.local` in Windows CMD; `cp .env.example .env.local` in Bash). Set:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

The second variable can contain the legacy anon key if needed. Never use a service-role or secret key in a `NEXT_PUBLIC_` variable. Public client variables are bundled into browser code; security relies on RLS, not hiding the publishable key.

**Important:** Ensure `.gitignore` excludes `.env` and `.env.*` except `.env.example`. The inspected source archive has an incomplete ignore file; fix it before staging local credentials. If sensitive credentials were ever committed, rotate them and address repository history.

### Database setup

1. Create or select the existing Supabase project; do not create a second database for an existing installation.
2. Open SQL Editor and run [`supabase/journal.sql`](supabase/journal.sql).
3. Confirm `journal_records` exists and RLS is enabled with the owner policy.
4. Enable email/password authentication. Configure email confirmation as appropriate.
5. Under Authentication → URL Configuration, configure the production Site URL and allowed callback URLs. For local development allow `http://localhost:3000/manifesting` and `http://localhost:3000/reset-password`.
6. Test with disposable accounts before storing real journal data.

The SQL creates the table if absent and recreates the ownership policy. It is not a complete versioned migration system; inspect any existing schema before applying changes.

### Running locally

```bash
npm run dev
```

Open http://localhost:3000. Sign in, select a journal year and chapter, then test a sample edit. Use the browser console and Supabase Table Editor to diagnose errors. Restart the dev server after changing environment variables.

## Testing

```bash
npm run typecheck
npm run build
```

The source includes historical manual test notes and `e2e.py`, a legacy Python Playwright script. It targets older routes, chapter numbering and environment-specific paths; update it before relying on it. There is no current npm test script or verified automated regression suite in the inspected package.

| Acceptance test | Expected result |
|---|---|
| Signup, confirmation, login, reset, logout | Correct session and navigation |
| Account isolation | Account B cannot read or write account A records |
| All 20 chapters | Controls edit and reopen correctly |
| Year/date isolation | Changing year, month or date does not overwrite unrelated entries |
| Reload and second device | Saved cloud record is restored for the same account |
| Network interruption | Pending edit survives reload and uploads after reconnect, where session remains usable |
| Existing local records | Opening each relevant page migrates missing cloud records |
| Concurrent edits | Document and verify last-write behavior |
| Mobile/PWA | Layout, touch controls and installation work on target devices |
| Hydration | No hydration mismatch in auth, journal or landing routes |
| Security | Anonymous and cross-account requests are denied by RLS |

Record commit, environment, device, test date and pass/fail evidence. Current release acceptance results remain pending.

## Production build

```bash
npm run build
npm start
```

Run with the required environment variables. The build must succeed before deployment is considered ready.

## Deployment

1. Import `AnishaPaturi/Dear-Life` into Vercel using the `main` branch.
2. Select Next.js, repository root `./`, and default build/output settings.
3. Add both environment variables from the existing Supabase project in Vercel Settings → Environment Variables. Do not create a new Supabase integration unnecessarily.
4. Deploy or redeploy after changing environment variables.
5. Set Supabase Site URL to `https://dear-life-five.vercel.app` and allow the production `/manifesting` and `/reset-password` redirects (and local callbacks when needed).
6. Verify login, record creation in `journal_records`, reload and second-device restoration.

## CI/CD pipeline

```mermaid
flowchart LR
    A[Local change] --> B[Typecheck and build]
    B --> C[Commit and push]
    C --> D[GitHub main]
    D --> E[Vercel build and deploy]
    E --> F[Production smoke tests]
```

This is the intended workflow. GitHub Actions regression gates and automated production smoke tests are recommended, not claimed as configured. Review Vercel deployment logs for each release. Roll back to a known-good deployment if necessary; database changes need a separate recovery plan.

## Security and privacy

Dear Life may hold sensitive personal reflections, health information, mood records and finances. Supabase Auth handles account authentication and session tokens; PostgreSQL RLS enforces record ownership. Use HTTPS, least privilege, and separate test accounts. Client route guards alone are not a security boundary.

Local IndexedDB data is not application-encrypted and may remain on a shared device. Do not assume logout erases cached journal records. The service worker caches public artwork, covers and icons rather than private API responses. No end-to-end encryption, formal privacy audit, compliance certification, or guaranteed data deletion workflow is claimed. Deleting an auth user cascades to that user's cloud journal rows; local copies and backups require separate handling. Avoid logging journal payloads, tokens or passwords. Use synthetic data in screenshots and issue reports.

## Performance and scalability

Bundled fonts, WebP artwork, public asset caching and local state reduce repeated asset loading and improve interaction responsiveness. Account/year keys and the composite primary key support targeted record retrieval. No load benchmarks have been established. Large JSONB payloads, frequent writes and local queue scans may become bottlenecks; measure before introducing batching, normalized tables, pagination or additional indexes.

## Monitoring and logging

Use Vercel build/runtime logs, Supabase API/auth/database logs and browser developer tools. The application emits journal sync status events and retries queued writes while signed in. A displayed saved status is not definitive proof that a particular record reached the database; verify the row and reload on another device. Dedicated error tracking, uptime alerts and sync metrics are future improvements.

## Backup and recovery

- Keep Git history for application source and schema; Git does not back up personal journal data.
- Review Supabase backup and export options for the actual project plan. Store exports securely and test restoration in an isolated project.
- Retain local browser data until every relevant existing page/year has been migrated and verified. IndexedDB can be cleared or evicted and is not a reliable permanent backup.
- Do not overwrite live records during recovery without checking for newer edits. A formal user-facing export/import and tested disaster recovery process are not yet established.

## Troubleshooting

| Symptom | Checks |
|---|---|
| Login unavailable | Confirm exact environment variable names, project URL, publishable key and redeployment |
| Confirmation/reset opens wrong site | Check Supabase Site URL and allowed redirects |
| Cloud sync pending | Check connectivity, session, SQL schema, RLS and API logs |
| Data missing on another device | Verify same account/year/date, cloud row and pending writes; reopen page |
| Old entries missing in cloud | Open their original account-scoped page/year; anonymous records do not auto-migrate |
| Build fails | Run `npm install`, typecheck and build; inspect the first error |
| Hydration warning | Preserve deterministic initial render; apply browser preferences after mount |
| PWA not installable | Use HTTPS and a supported browser; check manifest and icons |

## Known limitations

- Cloud integration has not completed live end-to-end verification in this documentation audit.
- Existing records migrate lazily, not all at once; anonymous preview records are not automatically migrated.
- Concurrent edits can overwrite whole payloads; no Realtime or field-level merge is implemented.
- Full offline navigation and offline authentication are not guaranteed.
- Theme and legacy cover storage are local; not every preference or asset is cloud-synchronized.
- Sync status may be misleading when no queued records exist; queue durability and race conditions need regression testing.
- Latest visual layouts, accessibility and native-device behavior require validation.
- Historical test documents and README-SUPABASE.md contain older implementation descriptions; use current source and this README for the current architecture.

## Roadmap

Proposed priorities, not delivery commitments:

- Complete production authentication, account isolation and cross-device acceptance tests.
- Harden queued writes, conflict handling and sync status accuracy.
- Provide explicit bulk migration, journal export/import and recovery tooling.
- Refresh current screenshots, mobile tests and accessibility audit.
- Add automated CI, versioned migrations and privacy-safe monitoring.
- Evaluate full offline support and private media storage only if needed.

## Version history

| Milestone | Description |
|---|---|
| Initial journal | Illustrated landing, navigation and local planners |
| Authentication and PWA | Supabase Auth, account scoping, manifest and artwork caching |
| 20-chapter refinement | Updated planners, wellness, finance, mood and home routines |
| Cloud/layout update | `journal_records` persistence, retry queue, skincare and period UI cleanup, income/body layout revision |
| Hosted deployment | Owner-reported Vercel deployment and Supabase configuration |

These are development milestones, not separate tagged releases. Package version remains `0.1.0`.

## Contributing

This is a personal project. Obtain maintainer permission before contributing. Create a focused branch, preserve all existing features and hydration fixes, update documentation, run typecheck/build and test affected chapters plus related regressions. Submit a pull request with changes, test evidence, screenshots using synthetic data, and known limitations. Never commit `.env.local`, private records or generated build directories.

Recommended future supporting documents: `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `docs/` guides for architecture, API, database, design, features, deployment, testing, user guide, troubleshooting and roadmap. These are proposed files, not links to files that already exist.

## License

No license file was present in the inspected source archive. The package is marked private. No open-source license or redistribution permission is granted by this README; obtain the rights holder's permission before reuse or distribution. Review artwork and third-party dependency licensing before any public release.

## Authors and acknowledgements

Maintainer: [AnishaPaturi](https://github.com/AnishaPaturi), repository owner. Acknowledgements to the Next.js, React, TypeScript, Supabase, Motion, GSAP, Fontsource and idb-keyval projects. Individual artwork attribution should be documented by the maintainer where applicable.

## Contact and support

Use the [Dear Life repository](https://github.com/AnishaPaturi/Dear-Life) and its Issues tab if enabled and accessible, or contact the maintainer privately. Include reproduction steps, expected and actual behavior, browser/device and release commit. Redact all personal entries, credentials and tokens. Report suspected security vulnerabilities privately rather than in public issues.

---

<div align="center">Dear Life, — a little journal for a lifetime.</div>
