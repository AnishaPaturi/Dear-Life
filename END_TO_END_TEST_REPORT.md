# End-to-End Test Report

**Date:** 2027-01-01  
**Scope:** Repository-local baseline on Windows; no external service/device.

## Executed checks

| Check | Result | Evidence |
|---|---|---|
| Dependency install | Passed | `npm ci`, Node v24.13.1 / npm 11.8.0; 576 packages installed |
| TypeScript | Passed | `npm run typecheck` / `tsc --noEmit` |
| Unit tests | Passed | `npm test`; 92 tests passed, 0 failed, including world movement, Nourishment period, medication reminder and finance export tests |
| Integration contract/unit suite | Passed | `npx tsx --test src/lib/integrations/__tests__/integrations.test.ts`; 21 tests passed, including Nourishment ID compatibility and explicit fixture data |
| Latest implementation revision | Passed | Typecheck, 92-unit-test suite, 21-integration-contract suite and PWA build passed after the Nourishment registry and connected module slices |
| Production web/PWA build | Passed with warnings | `npm run build`; Vite 8.4.5 built 2,004 modules and generated service worker/precache, including the My Little World room stage |
| Dependency audit | Findings; command exits nonzero for advisories | After non-forced `npm audit fix`, 5 development-dependency advisories remain (4 moderate, 1 high); `npm audit --omit=dev` reports 0 vulnerabilities. PWA fix requires an incompatible major downgrade; Capacitor CLI tar fix needs an unverified major override |

Build warnings observed: Vite config uses `__dirname` under native config
loading, and at least one JavaScript chunk exceeds 500 kB minified. Neither
prevented the build.

## Not executed / not verified

- Browser UI/E2E scripts, live barcode lookup, authenticated Supabase auth/RLS,
  Edge Function calls, Booklynn backend/app synchronization, or live
  database migration.
- Website deployment, GitHub workflow/CI run, native iOS compile, IPA
  generation/signing, installation, or physical-device verification.
- PWA installation/update/offline lifecycle, camera/barcode permissions,
  cross-device sync, native/push notifications, closed-app recovery, and
  screen-reader/keyboard testing.
- The full specification's responsive width matrix and performance/frame-rate/
  memory measurements.

The detailed historical `TEST_REPORT.md` and separately documented
browser/database integration scenarios have not been re-run as part of this
audit. The local contract suite above is test code and does not establish a
deployed Booklynn connection.
