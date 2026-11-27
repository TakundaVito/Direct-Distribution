# Direct Distribution SupplyNest

A Next.js / TypeScript app for the Canadian business: product shopping, delivery checkout, rental and photography requests, customer accounts and a secure administrator desk. Uses Supabase Postgres/Auth/Storage and PayPal Orders v2; deployment target is Render, Node 22.

## Run locally

Use Node 22. From this folder run `npm ci` and `npm run dev`, then open http://localhost:3000. On Windows, `Start-SupplyNest.cmd` starts the same preview. The current development preview is intentionally usable without credentials.

- `/products`: product catalogue and Add to bag.
- `/cart`: quantities, remove items and continue to checkout.
- `/checkout`: contact/delivery address, available shipping service, estimated arrival range, tax/total review and configured PayPal sandbox buttons.
- `/account`: Supabase customer registration, confirmation, sign-in, password recovery, saved delivery details and private order history.
- `/admin`: owner/staff dashboard for orders/delivery locations/tracking, rental and photography approvals, inventory, shipping/tax rules, customer profile list and audit history.
- `/rentals`, `/photography`, `/bookings`: existing date checks and optional-detail booking request flows.

Without Supabase/PayPal credentials, checkout reviews a draft address/subtotal but takes no payment or order. Accounts and business settings require actual connections. The admin preview contains no real customer data and cannot save. No shared demo login or default administrator password is provided.

## Connect the business services

Follow [Checkout and account setup](docs/COMMERCE_SETUP.md) for the exact Supabase configuration, first-owner provisioning, authenticator verification, shipping/tax setup and PayPal sandbox steps. Configure ignored `.env.local` locally and Render environment groups in deployment; `.env.example` lists the keys.

The user confirmed Canada as the dispatch country. Dispatch city, delivery destinations, rates, handling/transit days, tax registration, current stock and final policies still require business configuration. Unknown values never become invented shipping promises or tax rates. `CATALOG_MODE=database` fails on database errors instead of substituting preview data.

Run `npm run db:migrate` and `npm run db:seed` against the intended development project. Seeds are unpublished with zero stock. Confirm and publish stock/prices in admin before enabling checkout. Create/confirm your own account, then run `npm run admin:bootstrap -- your-email@example.com` in a trusted operator terminal to provision the initial owner. This refuses a second bootstrap once an owner exists. Web administrator access always requires the database role and TOTP AAL2 assurance.

## Payment and delivery behaviour

The browser submits product IDs/quantities and the delivery address, never prices. The server re-prices from locked rows, checks a quote revision, reserves stock atomically, and writes order/items/access/outbox together. Abandoned checkouts expire after 30 minutes; the Render Blueprint includes a five-minute release job. In-flight payment reservations stay reserved until reviewed/confirmed.

PayPal create/capture uses stable provider retry IDs and verifies local identity, exact CAD amount and completed capture status. Only a verified, idempotent PayPal capture webhook marks an order paid and writes its paid outbox event. The browser redirect cannot confirm payment. Guest order access requires a 256-bit token held in that checkout browser's session storage; signed-in customers use verified account ownership. Entering the same email never grants access to another guest's order.

Shipping estimates combine configured handling/transit business days, skip weekends, and disclose holiday/carrier uncertainty. Customer addresses remain in form memory until submitted to the server, and are saved to the profile only when requested. New orders store the recipient, street, optional unit, city, region, postal code, country, email and optional phone for fulfilment.

Rental requests are enquiries, not inventory reservations. Admin confirmation uses a Postgres exclusion constraint to prevent overlap, including buffer days. Every saved admin change writes an audit entry. All application tables have RLS enabled; private data has no anonymous/user-session browser policies. Server endpoints enforce ownership or role checks.

## Checks

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`.
- `npm run test:e2e` supplies desktop/mobile Playwright smoke specs; install Chromium on that test host to run them.
- `npm run checkout:expire` releases abandoned checkout stock.

For SQL integration tests, explicitly set `POSTGRES_TEST_URL` to a disposable database ending in `_test`, with migrations and minimal Supabase auth/storage fixture schemas applied. Never target a business database: these tests insert/delete fixtures and temporarily add a failure constraint to verify transaction rollback. Supabase-specific REST tests additionally require `RLS_TESTS=true` and real disposable-project credentials; skips are not passes.

The isolated local PostgreSQL 18 suite and Node 22 tests passed. See [validation](docs/VALIDATION.md) for the latest counts and browser checks. Actual Supabase Auth/email/MFA/REST, PayPal sandbox network transactions/webhook delivery and Render deployment still require the intended service accounts.

## Remaining launch work

TODO(client): configure service credentials, initial owner, shipping/tax rules, approved stock/prices, policy wording, privacy/retention contact, photography packages, pickup/delivery arrangements and imagery rights.

TODO(dev): email outbox dispatch, automatic uncertain-payment reconciliation, live refund/reversal event handling, expanded end-to-end/provider integration checks, Lighthouse budgets and the final launch runbook. These are not presented as completed production features. Keep PayPal in sandbox while they remain outstanding.

See [decisions](docs/DECISIONS.md), [source attribution](docs/SOURCES.md), [full file list](docs/FILES.md), and the [setup guide](docs/COMMERCE_SETUP.md). Source is in `src/`, migrations in `drizzle/`, tests in `tests/`, and background scripts in `jobs/`. `render.yaml` defines deployment; no deployment has been performed.

## Publish online

See [publishing status and deployment options](docs/PUBLISHING.md). `render.preview.yaml` is a free online-review configuration that keeps real orders and payments disabled; `render.yaml` is the business deployment that requires Supabase and reviewed hosting costs. The app uses Render’s assigned URL automatically unless a custom site URL is explicitly set. A hosting connection and remote source repository are still required; no public deployment has been made.
