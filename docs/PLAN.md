# M0–M2 delivery

M0: Next.js App Router, strict TypeScript, server-only database and Supabase clients, health route, environment validation, Render blueprint and CI.

M1: Drizzle schema, versioned SQL with RLS and an exclusion constraint, unpublished seed catalog, pure integer-cent pricing/tax/availability, unit tests and opt-in live RLS tests.

M2: Responsive catalog, product and rental details, photography, metadata, structured data, sitemap, robots and explicit legacy redirects. Stop before checkout or admin implementation.

Risks: the live storefront could not be retrieved. Kit prices are reference values, not approved business facts. Tax registration, tax rules, shipping, damage deposits, rental rate units, imagery rights and policies need client approval. Supabase credentials are absent; database verification cannot be claimed. Render deployment requires the user's account and environment configuration.
