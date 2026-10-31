# Student Project Tracker

A professional workspace for managing student rosters, project groups, review visits, and project progress. Every teacher signs up with an individual account and gets a separate private dataset.

## Local setup

1. Install Node.js 20 or newer and create a Supabase project.
2. In Supabase, enable email/password sign-in and configure the project Site URL plus allowed redirect URLs for your local and deployed app (include `/login` and `/reset-password`). Configure email delivery before accepting public signups.
3. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
4. Copy `.env.example` to `.env.local`. Add `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and a random `SESSION_SECRET` of at least 32 characters.
5. Run `npm install` and `npm run dev`, open http://localhost:3000, and create an account.

## Accounts and data privacy

- Public email/password signup, sign-in, forgot-password email, and password reset flow
- HttpOnly signed app session; Supabase access token stays in an HttpOnly cookie
- Each account's tracker snapshot is stored by its Supabase Auth user ID in `tracker_accounts`; API queries only the signed-in user's row
- Row Level Security is enabled and direct client access is revoked; server API uses the private service role key
- Local browser cache keys are namespaced by account ID

Set Supabase Auth's Site URL to your deployment origin and add the exact local/deployed callback URLs to the redirect allow list. Configure SMTP/email delivery for reliable public account confirmation and password reset. Password reset redirects to `/reset-password`. The reset page accepts Supabase's normal access-token fragment redirect and token-hash links. Add both local and deployed origins to Supabase's allowed redirect URLs.

## Features

- Dashboard totals and group visit summaries
- Student add/edit/search/delete and Excel/CSV import with required-column validation, incomplete-row skipping, and duplicate roll-number protection
- Create groups by selecting multiple unassigned students
- Project status and due date per group
- Timestamped visit count and notes history per group
- Progress charts and Excel export
- Light/dark appearance preference

For deployment, configure the same private environment variables in your host. Back up the Supabase project regularly. Supabase Auth email limits and SMTP settings depend on the project plan/provider; production use should use configured SMTP.
