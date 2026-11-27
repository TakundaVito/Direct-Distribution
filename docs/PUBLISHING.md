# Publishing Direct Distribution

## Status on 27 November 2026

Source is committed locally, with no remote repository configured. Supabase is now connected. Its discovered project belongs to a different application and has not been modified. A new Direct Distribution project requires the user to select its organization. Render tools are installed but authorization is incomplete (the workspace lookup returned USER_NOT_LOGGED_IN). No hosting service, public URL, Supabase project, real administrator or payment account has been provisioned by this publishing task.

## Online review deployment

`render.preview.yaml` deploys the existing Next.js app on a single Render Free web service in catalog preview mode. It needs no database secrets, migrations or paid cron. Health checks use `/` because the database health endpoint correctly returns 503 when no database is connected.

The app automatically uses Render's `RENDER_EXTERNAL_URL` for canonical links and same-origin form checks when `NEXT_PUBLIC_SITE_URL` is not explicitly set. This avoids a hosted preview accidentally validating forms against localhost. An explicit custom domain remains supported.

This publishes a review version of the actual app: products, rental pages, bag, draft delivery form, account screens and read-only admin preview. It does not activate registration, persistent bookings, order placement or payment. Render's Free service can sleep when idle and is intended for preview, not a production shop. See [Render Free service guidance](https://render.com/docs/free) and [automatic environment variables](https://render.com/docs/environment-variables).

## Business deployment

Use `render.yaml` only after connecting the repository and Supabase project and configuring the required environment group. This blueprint includes paid web instances and a checkout-expiry cron; review the actual hosting charges before provisioning it.

Follow [commerce setup](COMMERCE_SETUP.md) to apply migrations, confirm stock/prices, configure Auth redirects, provision the owner, enforce TOTP, approve policies and shipping/tax rules, and test PayPal sandbox. Keep PayPal in sandbox. The existing Shopify domain has not been changed, and DNS cutover is a separate step after the hosted app is verified.

The app uses Node/Postgres server features. The available Sites hosting runtime is different, so this task preserves the agreed Render/Supabase stack instead of rewriting the app for another host merely to obtain a URL.

The Render deployment skill requires a pushed GitHub/GitLab/Bitbucket source repository before provisioning a Git-backed service. The local repository still has no remote. Organization and repository details have been requested from the user; no project, hosting service or paid resource was created.
