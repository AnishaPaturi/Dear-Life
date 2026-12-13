# Supabase authentication setup
1. Create a project at https://supabase.com/dashboard. In Connect or Settings > API Keys copy the project URL and publishable key (legacy anon key also works). Never use a secret/service-role key.
2. Copy `.env.example` to `.env.local` and fill both values.
3. In Authentication > URL Configuration set Site URL to http://localhost:3000 and add http://localhost:3000/manifesting and http://localhost:3000/reset-password to Redirect URLs. Add equivalent HTTPS production URLs when deployed. Enable email/password and email confirmation.
4. Run `npm install` (updates the lockfile with the new SDK), then `npm run dev`. Test signup, confirmation, login, logout and password reset. For phone testing use the actual LAN origin in redirect settings, or deploy HTTPS.
5. Test two accounts in the same browser: journal entries must not appear in the other account. Existing anonymous preview data is not migrated automatically. Local IndexedDB is not encrypted and is not a substitute for cloud security.

This update implements client authentication and protected rendering, not server authorization or cloud journal synchronization. No journal tables or storage buckets are deployed. Before cloud persistence, implement RLS on every user-owned table and private media policies. Theme preference remains device-wide. Dependency download and live testing were unavailable in the build environment. Do not use `npm ci` until npm install updates the lockfile.

## Journal cloud persistence update
Run `supabase/journal.sql` in your existing project's SQL Editor before using this version. Existing account-scoped local records are uploaded when their corresponding page/year is opened if no cloud record exists. Pending changes retry while signed in and online. Cloud records take precedence over clean local cache; concurrent edits to the same record use last successful upload (avoid simultaneous edits). Theme remains device preference. No live database deployment or cross-device test has been performed.
