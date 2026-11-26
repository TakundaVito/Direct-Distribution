# AGENTS.md: SupplyNest

## What this is
A secure order, rental-booking and service-booking web app for a small Canadian business
("Direct Distribution SupplyNest"): products (money-saving binders), event rentals (arch, bench),
photography packages, and wholesale accounts. Currency CAD (USD price list later). Checkout via PayPal.
Hosting: Render (web service + cron jobs). Data, auth and files: Supabase (Montreal region).

## Stack (do not swap without asking)
- Next.js (App Router) + TypeScript strict, Node 22, deployed on Render
- Supabase: Postgres, Auth (admins, TOTP MFA), Storage (images, contracts)
- DB access from the server only: Drizzle ORM over the Supabase pooled connection string
  (transaction pooler, `prepare: false`). Schema and migrations live in the repo (drizzle-kit).
  Migrations use the direct connection string. RLS policies and extensions (btree_gist) live in SQL migrations.
- `@supabase/ssr` for admin sessions. Customers check out as guests in v1.
- Validation: Zod on every server input
- Tests: Vitest (unit, integration), Playwright (e2e smoke)
- Payments: PayPal REST Orders v2 via fetch (server) + @paypal/react-paypal-js (buttons)
- Images: sharp on upload, optimized WebP into Supabase Storage (public bucket `product-images`),
  private bucket `contracts`; next/image remotePatterns for the Supabase host
- Email: provider-agnostic interface, Resend adapter

## Commands
- `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`
- `npm test` (unit + integration), `npm run test:e2e`
- `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`

## Non-negotiable rules
1. Money is integer cents everywhere. Never floats for stored amounts.
2. The browser never sends prices. The server re-prices every cart from the database.
3. All secrets from environment variables. Never commit secrets. Provide `.env.example` only.
4. The Supabase service-role key is used only in server-only modules (`import "server-only"`).
   It must never reach client bundles. Add a test or lint rule that fails if it is imported client-side.
5. Row-level security is ON for every table, deny by default. Anonymous read policies exist only for
   published catalog tables (products, rental_items, photo_packages, product_images). Orders, bookings,
   payments, applications, outbox, audit_log are never readable with the anon key. Test this.
6. PayPal webhooks: verify the signature, store the raw event in `webhook_events` (unique event id),
   process idempotently. The webhook is the source of truth for "paid", not the browser redirect.
7. Rental double-booking is prevented by a Postgres exclusion constraint (btree_gist), not just app code.
8. Orders and their outbox email jobs are written in the same DB transaction.
9. Every state-changing admin action writes to `audit_log`.
10. No raw SQL string concatenation. Parameterized queries only.
11. Do not invent business facts (prices, policies, tax registration). Use `TODO(client)` markers.
12. Demo payments (`DEMO_MODE=true`) must be impossible when `NODE_ENV=production` and `PAYPAL_ENV=live`.

## Definition of done (every task)
- `npm run typecheck`, `npm run lint`, `npm test` all pass; new logic has tests.
- No secrets, no console.log of PII, no hidden TODOs (use `TODO(client)` or `TODO(dev)`).
- Short summary of what changed, what was tested, and what remains.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## User-authorized scope update
The user now requires optional customer accounts, product checkout with delivery-address capture and shipping estimates, and admin accounts. Keep Supabase Auth and PayPal sandbox. Guest checkout remains supported. Canada is the confirmed dispatch country; specific city, shipping destinations, rates and times remain owner configuration.
