# Feature Parity & Merger Audit (`FEATURE_PARITY.md`)

> Historical merger inventory. Current repository classifications and the
> product-facing Nourishment label are tracked in
> [`FEATURE_PARITY_MATRIX.md`](FEATURE_PARITY_MATRIX.md); do not use the
> historical status column as a current release claim.

This historical document tracks the original Dear, Life and Kitty Bites source
applications. Kitty Bites is now labeled **Nourishment** in Dear, Life; legacy
source names and identifiers may remain. Current repository status is in
[`FEATURE_PARITY_MATRIX.md`](FEATURE_PARITY_MATRIX.md).

| Feature | Original App | Original Source | Web | Native / Capacitor | Backend / DB | Merged Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Living Illustrated Dashboard** | Dear, Life | `src/components/views/TodayDashboard.tsx` | Yes | Yes (PWA + Cap) | `journal_records` / unified | Preserved & extended with Nutrition, Fasting, & Reading widgets | Implemented (Baseline) -> Extending |
| **Unified Navigation & Shell** | Dear, Life | `src/App.tsx` | Yes | Yes | N/A | Responsive sidebar + mobile bottom bar with Nourishment, Wellness, Finance, Reading | In Progress |
| **Authentication & Profiles** | Both | `src/store/AuthContext.tsx`, `AuthScreen.tsx` | Yes | Yes (Cap + Deep Link) | `auth.users`, `profiles` | Single Supabase Auth + unified `profiles` table | Implemented (Baseline) -> Extending |
| **Food Diary & Meal Slots** | Legacy Nourishment source | `src/rn/screens/DiaryScreen.tsx`, `FoodLogModal.tsx` | Yes | Yes | `food_logs` | Integrated into the Nourishment module with Breakfast/Lunch/Dinner/Snacks/Custom | Planned |
| **Food Catalogue & Search** | Legacy Nourishment source | `src/data/foodCatalogue.js` | Yes | Yes | `food_catalogue`, `custom_foods` | Full starter catalogue + custom foods + regional aliases | Planned |
| **Nutrition & Micros Engine** | Legacy Nourishment source | `src/lib/nutrition.js` | Yes | Yes | `food_logs`, `nutrition_goals` | Preserved exact calculation logic, `null` for unknown micros | Planned |
| **Nourishment AI Coach** | Legacy Nourishment source | `src/lib/kittyBrain.js`, `KittyScreen.tsx` | Yes | Yes | Supabase Edge Function (`gemini-nutrition`) | Server-side Gemini + deterministic NL parser fallback | Planned |
| **Voice & Image Food Logging** | Legacy Nourishment source | `src/lib/voiceLogger.js`, `FoodLogModal.tsx` | Yes | Yes (Cap Camera/Mic) | Edge Function / Local | Web Speech + Camera/Upload + manual confirmation | Planned |
| **Recipes, Meal Plans & Pantry** | Legacy Nourishment source | `src/lib/plannerEngine.js`, `KitchenScreen.tsx`, `PlannerScreen.tsx` | Yes | Yes | `recipes`, `meal_plans`, `pantry_items`, `grocery_items` | Integrated with Dear, Life Calendar & optional Finance grocery expense | Planned |
| **Unified Hydration Tracker** | Both | `WaterGlass.tsx`, `WellnessView.tsx`, `WellnessScreen.tsx` | Yes | Yes (Widget) | `hydration_logs` | Single canonical hydration store + animated `WaterGlass` | Planned |
| **Unified Sleep Tracker** | Both | `SleepDial.tsx`, `WellnessView.tsx`, `WellnessScreen.tsx` | Yes | Yes (Widget) | `sleep_records` | Single canonical sleep store + interactive `SleepDial` + analytics | Planned |
| **Fasting Timer & Schedules** | Legacy Nourishment source | `WellnessScreen.tsx`, `src/lib/nutrition.js` | Yes | Yes (Widget) | `fasting_sessions` | Persisted timestamp-based timer (survives reload/offline) | Planned |
| **Fitness & Body Tracking** | Both | `FitnessView.tsx`, `WellnessScreen.tsx` | Yes | Yes (Widget) | `workouts`, `body_measurements` | Unified workout templates, sets/reps, body weight & measurements | Planned |
| **Wearables & HealthKit/Connect** | Legacy Nourishment source | `src/lib/wearables.js` | Capability Check | Cap Adapter | `wearable_imports` | Platform capability abstraction + honest browser fallback | Planned |
| **Unified Habit Engine & Garden** | Both | `HabitGarden.tsx`, `HabitsView.tsx` | Yes | Yes (Widget) | `habits`, `habit_completions` | Canonical habit engine with auto-completion from domain events | Planned |
| **Unified Goals & Achievements** | Both | `GrowthView.tsx`, `src/utils/achievements.ts` | Yes | Yes | `goals`, `achievements` | Shared goal engine across all modules | Planned |
| **Planner, Tasks & Focus Tree** | Dear, Life | `PlannerView.tsx`, `FocusView.tsx`, `FocusTree.tsx` | Yes | Yes (Widget) | `tasks`, `focus_sessions`, `calendar_events` | Preserved + integrated with Meal Plans & Booklynn | Implemented (Baseline) -> Extending |
| **Finance & Illustrated Wallet** | Dear, Life | `FinanceView.tsx`, `FinanceWallet.tsx`, `SavingsJar.tsx` | Yes | Yes (Widget) | `finance_transactions`, `finance_budgets` | Preserved + integer minor units + optional grocery expense link | Implemented (Baseline) -> Extending |
| **Journal, Mood & Vision Board** | Dear, Life | `JournalView.tsx`, `MoodFace.tsx`, `GrowthView.tsx` | Yes | Yes | `journal_entries`, `mood_logs` | Preserved with strict user-only RLS | Implemented (Baseline) |
| **Booklynn Integration** | Dear, Life | `src/lib/integrations/booklynnHandler.ts`, `supabase/functions/integration-*` | Yes | Yes (Widget) | `external_connections`, `external_activities`, `books` | Preserved & finalized (`BOOKLYNN_INTEGRATION.md`) | Implemented (Baseline) |
| **Offline-First & Sync Engine** | Both | `src/store/idb.ts`, `src/lib/sync.ts`, `syncEngine.js` | Yes (IndexedDB) | Yes (Cap Prefs/IDB) | `journal_records` + domain tables | Unified account-scoped IndexedDB outbox + retry | In Progress |
| **Native iOS Widgets (WidgetKit)** | Legacy Nourishment source | `src/widgets/*`, `widgetBridge.js` | N/A | Yes (SwiftUI + App Group) | Local App Group | 8+ WidgetKit families (Nutrition, Hydration, Fasting, Sleep, Habits, Finance, Reading) | Planned |
| **PWA & Service Worker** | Dear, Life | `vite.config.ts`, `PWAUpdateBanner.tsx` | Yes | N/A | N/A | `vite-plugin-pwa` with safe cache invalidation & update prompt | Implemented (Baseline) -> Hardening |
