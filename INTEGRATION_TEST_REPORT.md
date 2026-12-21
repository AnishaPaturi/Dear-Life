# Local integration verification

**Ready for staging evaluation. Production release blocked.** The source baseline was Dear-Life main 1a2cec2. No production data or external account was used. See INTEGRATION_DEPLOYMENT.md for reproduction.

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript | Pass | npm run typecheck |
| Edge source | Pass | Deno check and lint on the three TypeScript files |
| Next.js production compilation | Pass | Next.js 15.5.29, 12 static pages generated, /journal/booklynn present. Local public configuration only. No separate ESLint command was configured in the baseline. |
| Database and sender contract | Pass | tests/integration.mjs, actual isolated PostgreSQL 18 cluster and migrations with auth roles provisioned locally. Signed test sender uses Node HMAC and the actual Edge handler verifies via Web Crypto. |
| Browser | Pass | tests/browser.mjs, Chrome with local production build, simulated Supabase Auth session and Edge transport routed to the actual handler and PostgreSQL. Tested Connected Apps horizontal overflow at 360, 390, 768 and 1440 pixels. |
| Prior navigation suite | Failed | Existing e2e.py attempted with only the port and screenshot location redirected. It counted zero of the expected hotspots and timed out locating the financial freedom button. Baseline Landing.tsx uses Let’s Bloom and no such control. The remaining legacy suite did not run. |

## Observed acceptance results

- Disconnected user generated a code. Signed test client paired. Browser showed connected and saved a 30-minute reading habit after reload. Unlinked state uses null, verified by regression assertion.
- Signed 35-minute reading session appeared on the correct daily planner, completed the habit and appeared in the Contents widget. A 20-minute listening session raised the total to 55. Duplicate requests left the same total after reload. Correction to 20 minutes of reading reduced combined activity to 40 and cleared the imported habit mark. The browser exercised focus, visibility change, simulated 503, retry, disconnect and rejection after revocation.
- PostgreSQL tests cover concurrent single-use code exchange, expired and invalid codes, authentication failure, signature mismatch, timestamp expiry, replay, mismatched account, owner isolation, RPC access, permission opt-in and revocation, private content removal, code rate limit, mixed batches, unknown version, extra fields, duplicate IDs and conflicts, old revisions, forced write failure and successful retry, midnight allocation, DST, deletion, completion reversal, history scope, progress report IDs, reconnect, retained activity and explicit purge. A seeded manual journal record remained intact.
- The simulated sender is not a deployed Railway application. The test session is not a real Supabase login. A reload verifies persistence but does not prove installed PWA lifecycle behaviour.

## Remaining gates and limitations

1. Apply the migration and configure secrets on a separate Supabase staging project. Validate Auth, PostgREST privileges, CORS, function URL rewriting, real gateway errors and Vercel preview settings. No external deployment performed.
2. Complete Railway and Flutter work in the companion handovers. No native login, background delivery, installed iOS/Android or signed deep-link validation performed. Real history export, queue retries and progress depend on the Railway worker. Pairing uses manual entry.
3. Reconcile legacy navigation tests with the actual application. Perform keyboard, screen-reader, physical phone, tablet, Safari, installed PWA and account switching checks. Verify every existing tracker and goal template with real user-selected mappings. No pre-existing configurable widget grid was found. The widget can be hidden, with its settings link retained on Contents.
4. Projection is computed on read from paginated canonical records. Verify performance with realistic long histories before launch. The current client refreshes visible pages by polling and on focus, resume and online events. It does not retain a private offline activity cache. Overnight allocation is proportional unless the sender supplies distinct segments. Standalone page and streak checkpoints are informational. Session totals drive local statistics. A disabled permission does not retroactively erase previous imports.
5. Validate privacy and capacity policies for event digests, private text, cover requests and retained history. Cover display contacts the allowlisted Open Library host. No production credentials, live activity, production schema changes or historical imports are included.
