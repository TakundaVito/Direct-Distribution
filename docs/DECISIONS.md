# Decisions and outstanding inputs

- Follow the supplied Next.js / Render / Supabase stack. Sites hosting uses a different runtime and is not the deployment target for this repository.
- Only M0–M2 are in this delivery. No checkout, capture, public booking submission, admin mutations or email dispatch is presented as functional.
- `CATALOG_MODE=preview` uses a dated snapshot of the existing Shopify catalog. `database` mode reads only published records and fails on database errors; it never silently substitutes sample data.
- Seeds are unpublished. Client approval is required before setting published=true. Prices are integer CAD cents. The preview is explicitly marked as non-transactional.
- Tax is configuration-driven. No unverified provincial tax table is installed. Pricing refuses to quote tax without a supplied, approved rule for the destination province.
- Rental dates are inclusive in the UI; storage uses a half-open range ending the day after the selected end plus buffer days. Buffer is after the rental. A single physical unit per rental item is the v1 assumption; published quantities on the old site must be confirmed before migration.
- Damage deposits, rental duration units, shipping thresholds, tax registration, business address, photography packages, policy wording, and contact details remain TODO(client).
- Do not publish invented LocalBusiness addresses, availability, ratings, photography pricing or policies. Use Organization and Service structured data where confirmed fields exist.
- No content-security-policy is loosened to fit an incomplete integration. Request-nonce CSP and actual PayPal integration verification belong to M7; baseline security headers are enabled now.
- Admin auth helper is server-only. Admin routes and session refresh enforcement will be implemented together in M6; the current helper alone is not authorization.
- Database migration and RLS tests require a disposable Supabase project. Tests explicitly skip when its credentials are missing; a skip is not evidence of passing RLS.
- No external Render/Supabase resources are provisioned in this task. Production requires reviewed migrations and environment groups. Node 22 is the deployment target; the local host provides Node 26, and the final test suite and production build were also verified with an isolated Node 22 runtime.
