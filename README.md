# Direct Distribution SupplyNest

Branded Next.js app for the existing store, with seven event rentals, eight products and rental / photography booking requests. Uses the logo supplied by the client. See [source attribution](docs/SOURCES.md).

## Run locally

Use Node 22 (the deployment target). The local build was also checked on Node 26, which is installed on the author's host.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Preview mode works without Supabase. It uses the dated existing-store catalog and does not save submissions, reserve inventory, send email or take payment.

## Connect Supabase and accept requests

1. Create a Supabase project in Canada (Montreal). Put credentials in `.env.local` locally and a Render environment group in production; never commit them or send them in chat.
2. Fill `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (transaction pooler), and `DIRECT_DATABASE_URL` (migrations). Set `NEXT_PUBLIC_SITE_URL` to the exact deployed origin; form POSTs enforce Origin.
3. Review and run `npm run db:migrate`, then `npm run db:seed`. Migrations expect Supabase's `auth`, `storage`, `anon` and `authenticated` roles/schemas, not a bare Postgres installation. Seeds intentionally remain unpublished, and do not overwrite approved edits.
4. Review catalog, imagery rights, inventory, rental rate units, buffer days and deposits. Publish approved records in Supabase. V1 assumes **one physical unit per rental row**; review multi-chair/table quantities before using it for real inventory.
5. Set `CATALOG_MODE=database`. Confirm the health endpoint returns 200. Configure the final privacy policy, retention/contact process and business details, then set `BOOKING_REQUESTS_ENABLED=true` to open submissions.
6. Run live RLS tests **only against a disposable test project** with `RLS_TESTS=true` and the test credentials. The test suite inserts and removes clearly identified fixtures.

Requests are pending enquiries, not reservations. Existing confirmed bookings and unexpired holds are checked server-side. Pending requests do not block inventory. A Postgres exclusion constraint prevents overlapping held/confirmed bookings, including their turnaround buffers. Any future approval action must map an exclusion violation to 409 and write its audit record in the same transaction.

Requests and an outbox event are written in one transaction. Retry keys use a transaction lock and payload fingerprint: retries return the existing reference; changing a submitted payload under the same key yields 409. The outbox does not yet send email. No public route reads customer booking records.

Shared database rate limiting works across Render instances. The preview uses an in-memory limiter. Production uses Render's client IP header (or a conservative shared bucket if it is absent); review proxy-header behaviour before changing hosts. IPs are hashed before storing in the limiter table. Periodic expiry of rate-limit rows should be added before launch.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm audit --audit-level=high
```

`npm run test:e2e` includes desktop and mobile Playwright smoke specs. Install Playwright Chromium on a development/CI host before running them. The browser walkthrough was verified through the app's browser automation; the Playwright runner is a separate check.

The opt-in local SQL integration suite uses `POSTGRES_TEST_URL` against a disposable database whose name ends in `_test`. It requires the migrations and minimal Supabase `auth`/`storage` schema fixtures. It temporarily changes an outbox constraint to verify rollback, so never target a real business database. The suite was run against isolated local PostgreSQL 18.

`npm run db:generate` generates schema changes. Security SQL, the generated range and exclusion constraint are a reviewed custom migration. Never use `drizzle-kit push` against production; inspect generated diffs for those custom constructs.

## Deploy on Render

Push this folder as a Git repository, then use `render.yaml` as a Blueprint. Configure the secret environment group, deployed origin and approved catalog. The Blueprint uses Node 22, two web instances, a pre-deploy migration and a database health check. Deployment has **not** been performed in this task. Database mode must not silently fall back to sample data.

## Included

- Responsive home, searchable/filterable rentals and products, detail pages, photography and booking request pages.
- Optional booking extras: phone, notes, photography package/time/location and unchecked marketing consent.
- Zod input validation, honeypot, bounded request body, same-origin POST checks, idempotency and shared rate limiter.
- Drizzle schema for catalog, orders, bookings, payments, webhook inbox, email outbox, audit log and admins; RLS on every table.
- Server-only Supabase / database clients, environment validation, security headers, CI, migrations and unpublished seeds.
- Page metadata, canonical/Open Graph fields, structured data, database sitemap, preview no-index robots and legacy redirects.

## Not enabled / not implemented

PayPal checkout/capture/webhooks, rental payment holds and expiry/reconciliation jobs, actual email sending, admin login/MFA/dashboard, booking approval screens, product upload, wholesale submissions, analytics, CAPTCHA integration and nonce CSP are future work. Payment settings are documented placeholders, not a working checkout. Policy pages are clearly labelled drafts. Photography package prices and portfolio images are not invented.

The kit originally scoped M0–M2; the user's follow-up expanded the delivery to include booking requests. Those follow-up instructions take precedence over the kit's stop point. Payment and admin milestones remain unfinished and are not represented as production-ready.

TODO(client): confirm tax registration/rules, shipping, rental rate duration, quantities, deposit policy, pickup/delivery, photography packages, approved policies, privacy contact and image rights. The pure pricing module requires explicit approved tax rules; it contains no assumed province tax table.

See [decisions](docs/DECISIONS.md), [delivery checks](docs/VALIDATION.md), [plan](docs/PLAN.md), `src/` for application source, `drizzle/` for migrations, `tests/` for unit/live checks and `e2e/` for browser specs.
