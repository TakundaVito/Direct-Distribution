# M0–M2 delivery

M0: Next.js App Router, strict TypeScript, server-only database and Supabase clients, health route, environment validation, Render blueprint and CI.

M1: Drizzle schema, versioned SQL with RLS and an exclusion constraint, unpublished seed catalog, pure integer-cent pricing/tax/availability, unit tests and opt-in live RLS tests.

M2: Responsive catalog, product and rental details, photography, metadata, structured data, sitemap, robots and explicit legacy redirects. Stop before checkout or admin implementation.

Scope update: the user explicitly requested rentals and bookings. After M2, add date checks, optional-detail rental/photography request forms, pending request storage, transactional outbox, idempotency and rate limiting. Payment and admin workflows remain future milestones.

Sources: the public Shopify feed was subsequently retrieved; 15 current products/rentals and their first images were captured. Reference prices still require client approval. Tax registration, tax rules, shipping, damage deposits, rental rate units, imagery rights and policies need client approval. Supabase credentials are absent; database verification cannot be claimed. Render deployment requires the user's account and environment configuration.

## User-requested expansion
Add product bag/checkout, full delivery address, configurable Canadian dispatch/shipping estimates, PayPal sandbox server integration, Supabase customer accounts, owner provisioning with enforced TOTP, and business dashboard for fulfilment/inventory/shipping/bookings. Validate database transactions, payment verification, ownership and access controls. Keep the existing localhost review running. External service activation requires account configuration.
