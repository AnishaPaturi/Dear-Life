# Database Schema (`DATABASE_SCHEMA.md`)

The unified Supabase PostgreSQL schema is defined in ordered, non-destructive migrations under `supabase/migrations/`:

1. `20261221_dear_life_production.sql`: `journal_records`, `profiles`, `push_subscriptions`.
2. `20261221_connected_apps_integrations.sql`: `external_connections`, `external_activities`, `integration_nonces`, `booklynn` sync RPCs.
3. `20261222_unified_dear_life_kitty_bites.sql` (legacy migration filename retained for compatibility; product label: Nourishment):
   - Extends `profiles` with nutrition goals, dietary preferences, fasting protocol, privacy settings, and widget preferences.
   - `food_catalogue` (authenticated read-only).
   - `custom_foods`, `food_logs`, `recipes`, `meal_plans`, `pantry_items`, `grocery_items` (strict user-owned RLS).
   - `hydration_logs`, `sleep_records`, `fasting_sessions`, `body_measurements` (canonical wellness tables with strict user-owned RLS).
