# Feature Parity Matrix

Statuses refer to this repository's current source and the local checks recorded
in `END_TO_END_TEST_REPORT.md`. A passing unit test verifies only the tested
logic, not every UI, device, service, or third-party reference-app feature.

## Core product and platform

| Capability | Repository evidence | Classification | Remaining evidence |
|---|---|---|---|
| Authentication/profile | `src/store/AuthContext.tsx`, Supabase profiles migration | Existing but incomplete | Live auth, RLS, account-isolation E2E |
| Home/dashboard | `TodayDashboard.tsx`, dashboard widgets and illustrations; new account defaults contain no sample activity | Existing but incomplete | Empty-state UX, full spec cards, responsive and accessibility checks |
| Planner/calendar/tasks/focus | `PlannerContext.tsx`, Planner/Focus views | Existing but incomplete | Full recurrence, restart, offline, cross-device acceptance |
| Habits/growth/journal/wellness/personal life | Existing views and account snapshots plus skincare, dream-list, text-memory and sanctuary entries | Implemented but incomplete | Live cross-device sync, media memories, full workflows and device verification |
| Finance | Transactions, budgets, savings goals, reports and selected-month CSV export; empty defaults preserve saved records | Implemented but incomplete | Accounts, imported/manual provenance and live end-to-end checks |
| Booklynn | Integration functions, local processor/UI, contracts | Existing but incomplete / externally blocked | Companion backend/app deployment and authenticated cross-app sync |
| PWA | Lavender manifest, service-worker precache and update prompt; built app shell reloads offline in local Chrome preview | Implemented but incomplete | Installed lifecycle/update behavior, offline data writes, iOS Safari and device verification |
| iPhone application | Capacitor source/project and manual unsigned IPA workflow | Existing but incomplete / externally blocked | macOS build, signing where needed, physical iPhone test |
| 2.5D rooms/character/pet | Seven distinct SVG rooms, layered avatar/cat, interactive furniture, deterministic grid A* movement, rotation-aware character/furniture footprints and depth keys; account-scoped Planner persistence | Implemented but incomplete | 84 Chrome screenshots saved under `artifacts/visual-qa`; all rooms checked at 320–1920 CSS px, modules at 390/1440, and local reload/migration persistence verified. Authenticated cross-device sync, exact sprite-bound tuning, renderer/device performance, and native WebView acceptance remain pending |
| Devotional Sanctuary | Added reflection tracking and a sanctuary UI | Implemented but incomplete / externally blocked | Verified Hanuman Chalisa registry, rights, audio and durable sync |
| Mythology Library | Added an original one-story reflection UI | Implemented but incomplete / externally blocked | Curated reliable catalog, daily assignment, rights and audio |
| Medication tracker | Added explicit medication entries, dose times, confirmed dates, account snapshot sync and foreground reminders | Implemented but incomplete / externally blocked | Native closed-app scheduler, RLS, time zones and device validation |

## Fitness parity

The repository has a working foundation, but no current official third-party
reference-app inventory was collected during this repository-first audit.

| Target capability from the specification | Evidence in Dear, Life | Classification |
|---|---|---|
| Manual activity/workout logging, history, goals | `FitnessView.tsx`, Planner state and workout utilities | Existing but incomplete |
| Plan editing, local adaptive suggestions, equipment-aware exercise selection | `fitnessPlan.ts`, `fitnessAI.ts`, Fitness UI | Existing but incomplete; local logic is not a complete AI coach |
| Guided strength exercise/set progression | `guidedWorkout.ts`, persisted session logic, unit tests | Existing and verified for covered pure logic; device lifecycle unverified |
| Rest timer, pause/resume and local session recovery | Fitness view and `fitnessSession.ts` | Existing but incomplete; physical iOS/restart checks pending |
| Workout discovery, licensed instructional demos, exercise substitutions | Some types/templates and guided exercise catalog | Existing but incomplete; no complete authoritative exercise-content audit |
| AI-generated plans/adaptive coach | Gated Gemini Fitness function and validation utilities are documented in the historical fitness audit | Existing but incomplete; live authenticated calls not verified |
| Fitness calendar, cycle integration, private progress photos, device health data | No complete implementation verified in this audit | Missing or blocked by authorized native integrations |
| Native reminders and closed-app recovery | Foreground web reminder logic exists; no verified native scheduler | Existing but incomplete |
| Workout-related unit tests | Plan, timer, guidance, and helper suites | Existing and verified: included in the passing local unit suite |

**Reference audit status:** Awaiting a current authoritative feature inventory.
No premium feature is represented as equivalent solely from its name.

## Nourishment parity

This is a repository capability inventory, not a claim of HealthifyMe feature
or premium parity. The checked-in `kitty_bites` provider ID, storage key,
nutrition types, module paths, and SQL migration filename remain internal
compatibility identifiers; the product-facing label is **Nourishment**.

| Target capability from the specification | Evidence in Dear, Life | Classification |
|---|---|---|
| Food diary, meal slots, custom foods and catalogue | `KittyBitesView.tsx`, `foodCatalogue.ts`, `NutritionContext.tsx` | Existing but incomplete |
| Nutrition math and missing-micronutrient handling | `nutritionEngine.ts`, its unit tests | Existing and verified for covered calculations |
| 7-day period review, targets and body measurements | `summarizeNutritionPeriod`, Nourishment Progress tab, persisted nutrition state | Implemented; live cross-device verification remains |
| Barcode validation, Open Food Facts lookup, manual fallback | `products.ts`, `scan.ts`, UI and barcode test scripts | Existing but incomplete; live network test not run |
| Photograph-based AI estimate with user review | Nutrition assistant and Gemini Nutrition function | Existing but incomplete; estimate is not exact, live AI not tested |
| Voice entry | Browser speech-recognition path with capability fallback | Existing but platform-dependent and incomplete |
| Recipes, meal planning, grocery list, pantry | `Kitchen.tsx`, nutrition state | Existing but incomplete |
| Fasting and hydration links | Nutrition and Planner state | Existing but incomplete; no fasting safety/parity verification here |
| AI meal suggestions, dietitian service, adaptive premium coaching | A server-side nutrition AI proxy exists; human service not present | Existing but incomplete; external AI cost/access and expert service are not equivalent |
| Native barcode/camera, health-device data, closed-app reminders | Capability detection exists; end-to-end native integration not verified | Existing but incomplete / external hardware-dependent |
| Open, verified food database coverage | Local catalogue plus Open Food Facts integration | Existing but incomplete; coverage, freshness, and accuracy are not certified |
| Renamed navigation, module title, assistant, errors, provider label | User-facing strings and provider registry updated; legacy internal ID retained | Implemented; UI smoke and deployed migration checks pending |

**Reference audit status:** Awaiting a current authoritative HealthifyMe free and
premium feature inventory. No unauthorized database/API access or subscription
bypass was used.
