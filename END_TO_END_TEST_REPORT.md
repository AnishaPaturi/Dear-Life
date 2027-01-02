# End-to-End Test Report

**Date:** 2027-01-02
**Scope:** Local Windows checks plus automated Chrome responsive visual and
interaction verification; no external service or physical device.

## Executed checks

| Check | Result | Evidence |
|---|---|---|
| Dependency install | Passed | `npm ci`, Node v24.13.1 / npm 11.8.0; 576 packages installed |
| TypeScript | Passed | `npm run typecheck` / `tsc --noEmit` after the account-synced world state and scene-navigation changes |
| Unit tests | Passed | `npm test`; 97 tests passed, 0 failed, including world path/collision, snapshot normalization, Nourishment period, medication reminder and finance export tests |
| Integration contract/unit suite | Passed | `npx tsx --test src/lib/integrations/__tests__/integrations.test.ts`; 21 tests passed, including Nourishment ID compatibility and explicit fixture data |
| Latest implementation revision | Passed in a clean locked-dependency copy | `npm run typecheck`; 107 unit tests; 21 integration contract tests; PWA build; responsive Chrome matrix; local world reload, collision placement, movement concurrency and legacy migration checks |
| Production web/PWA build | Passed with warnings | `npm run build`; Vite built 2,015 modules and generated service worker/precache. Main chunk remains >500 kB |
| PWA offline app shell | Passed in local Chrome preview | After service-worker control and initial precache, taking the browser context offline and reloading still rendered My Little World. Built manifest colors match the Lavender Sanctuary. Installed-PWA lifecycle and offline writes were not covered |
| Room/UI browser pass | Passed for captured local-browser scope | `tests/capture-visual-matrix.mjs`; 84 saved screenshots cover all seven rooms at 320/375/390/430/768/1024/1440/1920 CSS px and all major pages at 390/1440. Horizontal overflow assertions passed at each view; contact sheets were visually inspected |
| World local persistence and legacy migration | Passed in Chrome local-preview mode | Changed hairstyle during character movement, walked in the corrected direction, added/rotated/dragged furniture, reloaded and verified room scene state. Separate browser contexts confirmed legacy settings import for the local-preview owner, rejection when the marker belongs to another account, and import of decor-only legacy state. Authenticated cloud and cross-device convergence were not exercised |
| Dependency audit | Findings; command exits nonzero for advisories | After non-forced `npm audit fix`, 5 development-dependency advisories remain (4 moderate, 1 high); `npm audit --omit=dev` reports 0 vulnerabilities. PWA fix requires an incompatible major downgrade; Capacitor CLI tar fix needs an unverified major override |
| Temporary browser dependency cleanup | Blocked | Playwright was installed with `--no-save --package-lock=false`; package manifests remain unchanged. A subsequent `npm ci` could not unlink the `lightningcss` native file because it was in use by an already-running local Vite process. Validation passed in the temporary node_modules tree; exact locked-tree restoration remains unverified. |

Build warning observed: at least one JavaScript chunk exceeds 500 kB minified.
It did not prevent the build.

## Not executed / not verified

- Live barcode lookup, authenticated Supabase auth/RLS, Edge Function calls,
  Booklynn backend/app synchronization, or live database migration.
- Website deployment, GitHub workflow/CI run, native iOS compile, IPA
  generation/signing, installation, or physical-device verification.
- PWA installation/update/offline lifecycle, camera/barcode permissions,
  cross-device sync, native/push notifications, closed-app recovery, and
  screen-reader/keyboard testing.
- Frame-rate/memory measurements, screen-reader/keyboard testing, native
  WebView, or authenticated cross-device persistence. Screenshot evidence and
  deterministic path tests are not proof of these runtime/device behaviors.

The detailed historical `TEST_REPORT.md` and separately documented
browser/database integration scenarios have not been re-run as part of this
audit. The local contract suite above is test code and does not establish a
deployed Booklynn connection.
