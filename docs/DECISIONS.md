# Decisions and outstanding inputs

- Follow the supplied Next.js / Render / Supabase stack. Sites hosting uses a different runtime and is not the deployment target for this repository.
- `CATALOG_MODE=preview` uses a dated snapshot of the existing Shopify catalog. `database` mode reads only published records and fails on database errors; it never silently substitutes sample data.
- Seeds are unpublished. Client approval is required before setting published=true. Prices are integer CAD cents. The preview is explicitly marked as non-transactional.
- Tax is configuration-driven. No unverified provincial tax table is installed. Pricing refuses to quote tax without a supplied, approved rule for the destination province.
- Rental dates are inclusive in the UI; storage uses a half-open range ending the day after the selected end plus buffer days. Buffer is after the rental. A single physical unit per rental item is the v1 assumption; published quantities on the old site must be confirmed before migration.
- Damage deposits, rental duration units, shipping thresholds, tax registration, business address, photography packages, policy wording, and contact details remain TODO(client).
- Do not publish invented LocalBusiness addresses, availability, ratings, photography pricing or policies. Use Organization and Service structured data where confirmed fields exist.
- Database migration and RLS tests require a disposable Supabase project. Tests explicitly skip when its credentials are missing; a skip is not evidence of passing RLS.
- No external Render/Supabase resources are provisioned in this task. Production requires reviewed migrations and environment groups. Node 22 is the deployment target; the local host provides Node 26, and the final test suite and production build were also verified with an isolated Node 22 runtime.

## Checkout and accounts scope update (26 November 2026)

- The user requested product checkout, shipping-day estimates, delivery-address capture, customer accounts and an admin account. The user confirmed Canada as the business location and PayPal sandbox as the initial payment environment. This supersedes the earlier guest-only milestone boundary; guest checkout remains available.
- Retain Supabase Auth for customer passwords, confirmation and recovery. Never introduce a local password database, shared demo login or hard-coded administrator credential. The initial owner is provisioned by an operator-only one-time CLI; every subsequent web admin request checks the database role and AAL2 authenticator assurance.
- Guest order access uses a random 256-bit token with only a SHA-256 hash stored in the database. The raw token is kept in sessionStorage for the checkout browser; it is not placed in URLs. Signed-in order history is based on the authenticated user ID, never email matching.
- Delivery addresses contain recipient, street/unit, city, province or region, postal code and country. Phone and saving to a customer profile are optional. Personal delivery details are not saved to browser localStorage.
- Shipping and tax are owner-configured. No business-specific rates, carrier service promises, origin city or tax registration have been guessed. Missing destination/rate/tax rules block payment. Estimates add approved handling and transit weekdays, exclude weekends and explicitly allow holiday/carrier delays.
- The browser submits only product identifiers/quantities and delivery details. Server quotes include a revision fingerprint; checkout re-prices against locked database rows and refuses changed reviewed quotes. Product stock is reserved for 30 minutes and decremented atomically. An expiry cron releases only abandoned, not in-flight, payments.
- PayPal captures are validated against internal order identity, CAD currency and integer-cent totals. Verified capture webhooks mark paid idempotently and write the receipt outbox record in the same transaction. The browser capture response cannot mark an order paid.
- A nonce-based Content Security Policy is now enforced, including PayPal frame/connect domains and the Supabase image origin. Browser testing verified local preview behavior; actual sandbox payment-domain behavior still needs PayPal credentials.
- Pending rental requests still do not reserve inventory. The admin may confirm agreed rental requests, with database exclusion enforcement and audit logging. Product payment and rental request flows remain distinct.
- TODO(dev): Actual email dispatch, automated payment reconciliation and live refund/reversal handling remain launch work. Ambiguous capture/network failures keep stock reserved for manual PayPal review rather than risking an unpaid release.
- TODO(client): Connect Supabase and PayPal sandbox, confirm delivery destinations/rates/times/tax rules/stock, supply approved policies and provision the first owner before real use.
