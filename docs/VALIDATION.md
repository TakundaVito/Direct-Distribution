# Delivery verification

Verified on 26 November 2026 in local preview mode. Exact final command results are recorded below after the final run.

Browser walkthrough: homepage with supplied branding and existing store imagery; rental search narrowed seven items to one arch; arch detail navigation; start/end selection; preview availability feedback; request link preserved dates and item; name and email alone accepted; preview response explicitly stated nothing was saved or sent. Phone/notes and marketing opt-in remained empty. Booking page checked at a 390px viewport; content fit without horizontal overflow.

HTTP checks: /rentals, /rentals/arch-rental, /products, /photography, /bookings, /robots.txt and /sitemap.xml returned 200. Valid preview availability returned available=null rather than claiming live availability. Valid same-origin booking POST returned 200 preview; untrusted Origin returned 403.

Isolated local PostgreSQL 18: migrations and seeds executed successfully against a fresh database with minimal Supabase auth/storage fixture schemas. Database tests verified request/outbox atomicity, concurrent duplicate retry, changed-payload rejection, buffer conflicts, rollback on an injected outbox failure, published catalog visibility, private booking/outbox RLS, anonymous write rejection, and the concurrent exclusion-constraint race. A duplicate generated constraint name and a parameter type ambiguity were found and corrected. These local checks do not replace testing Supabase REST/Auth/Storage against the actual service.

Not verified: actual Supabase service migration/REST/Auth/Storage behavior, Render deployment, PayPal integration, email dispatch and Lighthouse budgets. Live database tests explicitly skip without the disposable-project configuration. Playwright runner smoke specs are provided but were not executed; the interaction walkthrough used the app browser directly.

Dependency audit: high and critical advisories from the initial dependency selection were resolved by updating Drizzle ORM and Vitest. Any remaining moderate development-tool advisories must be recorded after the final audit; do not treat an allowed audit threshold as zero advisories.

Final checks: 45 tests passed with the isolated PostgreSQL suite enabled; 14 Supabase-specific tests skipped. TypeScript and ESLint passed. Node 22.22.0 tests passed (45 passed, 14 skipped); Next.js production build passed on Node 22. Production preview HTTP checks returned 200 for home, rentals, bookings and preview availability, and old Shopify product URLs reached the correct new product/rental pages. Audit at high threshold passed; four moderate development-tool advisories remain in drizzle-kit’s legacy esbuild dependency chain. No high/critical advisories remain.

The optional HTTP smoke run with submissions enabled was blocked by automatic approval review with no detail beyond “blocked by policy.” Production preview HTTP checks and isolated database integration checks completed separately. No live submissions were enabled.

An optional local HTTP smoke run with booking submissions enabled was blocked by automatic approval review (no reason beyond policy supplied). The safer production preview smoke check passed instead; request persistence was verified directly in the isolated PostgreSQL integration suite. All temporary application and database servers were stopped after verification.
