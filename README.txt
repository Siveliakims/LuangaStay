LUANGWASTAY — TRAVEL MARKETPLACE
================================

LuangwaStay brings accommodation booking, safari guides and locally hosted
experiences together in one mobile-first marketplace. The Next.js App Router
application is in /app and keeps the existing forest-green, cream and gold design.
The prior static HTML/JavaScript site has been removed; the Next.js app is the
single active frontend.

LOCAL DEVELOPMENT
-----------------
1. Install Node.js 20.9 or later and npm.
2. Copy .env.example to .env.local and set the Supabase URL and anon key.
3. Apply supabase/schema.sql to a new Supabase project.
4. Configure the Supabase Auth site URL, redirect URLs and email confirmation.
5. Add the server-only Supabase service role key, Stripe keys and OpenAI key.
6. Run npm ci, then npm run dev.

Do not expose SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY,
STRIPE_WEBHOOK_SECRET or OPENAI_API_KEY to browser code. Only NEXT_PUBLIC_*
values are sent to the browser. The Google Maps Embed API key is optional; map
links continue to work without it.

FEATURES
--------
- Public accommodation, safari guide and experience marketplaces.
- Location, dates, guests and maximum nightly price filters for stays.
- Listing photos, amenities, host information, ratings, dual ZMW/USD prices,
  Google Maps links/embeds and availability calendar controls.
- Supabase email/password sign-up, confirmation callback, sign-in and sign-out.
- Tourist, property owner, safari guide and administrator roles. Administrator
  access is assigned by an existing administrator; it is never self-selected.
- Owner listing creation/editing, approval workflow, bookings, payouts and
  messaging dashboard.
- Date-overlap-safe booking holds, server-side Stripe Checkout and signed
  webhook processing. Booking prices are calculated in PostgreSQL, not trusted
  from the browser. Stripe charges USD; ZMW remains the local display currency.
- OpenAI travel assistant API with listing context and multilingual responses.
- PostgreSQL RLS policies, listing review, ratings, storage policies and SEO
  metadata, robots.txt and sitemap.xml.

DEMO MODE
---------
When Supabase is not configured, public pages show clearly marked preview
listings. Preview listings cannot be booked. Live booking requires a configured
Supabase project, applied schema, Stripe keys and a registered webhook endpoint.

SUPABASE
--------
The schema is intended for a new project and should be applied once. If you
already have production tables, compare them and write a reviewed migration;
do not blindly replace existing data or disable RLS. Sign-up metadata may request
only tourist, property_owner or safari_guide. The database trigger rejects any
attempt to self-assign administrator.

Configure the Stripe webhook URL as:
  https://YOUR-DOMAIN/api/payments/webhook

Subscribe it to checkout.session.completed,
checkout.session.async_payment_failed and checkout.session.expired. Configure
OPENAI_API_KEY and (optionally) OPENAI_MODEL for the assistant. Set
NEXT_PUBLIC_SITE_URL to the deployed origin for redirects and SEO URLs.

PAYMENT AND OPERATIONS
----------------------
Stripe Checkout currently charges cards in USD. The SQL booking function takes
a short-lived reservation hold under a per-listing transaction lock and checks
date conflicts, guest capacity, listing approval and availability. Payment
webhooks must pass signature verification before confirming a booking. A late
successful payment that can no longer be fulfilled is automatically refunded.
Payout rows are recorded after verified payment; actual transfers to hosts still
require an explicitly configured payout provider and reconciliation process.

Set up production rate limiting for the public AI endpoint and contact/message
endpoints at the hosting edge before high-traffic launch. Test Supabase RLS,
Stripe test-mode checkout/webhooks and email confirmation URLs in staging.
