# Launch checklist

The code for milestones 1 to 7 is built. Everything below needs an account, a decision or an answer from the client.

## 1. Before merging `develop` into `main`

Pushing `main` deploys the live site, so set these in Vercel first. `.env.example` explains each one.

- [ ] Sanity: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `SANITY_WEBHOOK_SECRET`
- [ ] Database: `MONGODB_URI`, `MONGODB_DB`. In Atlas, allow Vercel to connect, then run `npm run db:indexes` against that database
- [ ] Email: `RESEND_API_KEY`, `EMAIL_FROM` (a verified domain), `QUOTE_ALERT_TO`, `CAREERS_ALERT_TO`
- [ ] Spam check: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`. Use real keys, not the test keys
- [ ] Admin: `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- [ ] Other: `NEXT_PUBLIC_SITE_URL`, `RATE_LIMIT_SECRET`, `CRON_SECRET`
- [ ] Never set `SANITY_WRITE_TOKEN` on Vercel

## 2. Production setup

- [ ] A separate production database, Sanity dataset and secrets
- [ ] Content in the production dataset. `npm run seed` writes only to `development`, so copy it with Sanity's dataset export and import
- [ ] A Sanity webhook for the live address, pointing at `/api/revalidate`
- [ ] The live address added to the Sanity project's CORS origins, so that `/studio` works
- [ ] A paid MongoDB cluster with backups, and one restore tested
- [ ] A Vercel plan that allows commercial use
- [ ] Domain, HTTPS and redirects working, and `/sitemap.xml` submitted to Google

## 3. Answers needed from the client (PRD 6.2)

- [ ] Phone, WhatsApp and public email (they show as `[PHONE]`, `[WHATSAPP]`, `[EMAIL]` until set in Studio, under Site settings)
- [ ] Privacy text, retention periods and where data may be stored. The privacy page says it is a draft
- [ ] Original logo and larger product photos
- [ ] About page text and company details
- [ ] The product data questions: OC parts, TPN, repeated part numbers, earthing strip and DC clip dimensions
- [ ] Who receives alerts and who may sign in

To replace the About or Privacy text, create a **Page** in Studio with the web address `about` or `privacy`. When the privacy text changes, also change **Privacy text version** in Site settings.

## 4. Checks on the live site

- [ ] Send one quote request and one job application, open both in `/admin`, then delete them
- [ ] Publish a change in Studio and see it on the site within 60 seconds
- [ ] Run Lighthouse on the home, product and job pages
- [ ] The client adds a product and a job without help

## 5. Measured on a local production build, 26 December 2026

Lighthouse 12, mobile. Accessibility and SEO scored 100 on the home, products, product, contact, about, careers and privacy pages. A job page was not measured, because there is no published job.

| Page | Performance | Largest paint, real throttling | Largest paint, simulated (Lighthouse default) |
|---|---|---|---|
| Home | 91 to 97 | 2.0 s | 2.7 to 3.5 s |
| Products | 88 to 96 | 1.9 s | 3.7 s |
| Product | 93 to 98 | 2.0 s | 2.5 s |

The target is 2.5 s on a simulated phone, so measure again on the deployed site.

## Still to decide

- [ ] An automated accessibility test in CI needs the `@axe-core/playwright` package
- [ ] Error monitoring (PRD 4.8) needs a service to be chosen, such as Sentry. Until then errors are only in Vercel's logs
