# Isovolt website: product requirements

| | |
|---|---|
| Version | 1.0, 24 December 2026 |
| Status | Ready for development. Assumptions are listed in section 6 |
| Language | English only for this release |
| Design | `design/option-a.html`, `design/option-a-desktop.png`, `design/option-a-phone.png` |
| Product data | `data/products.json` (14 products, 67 sizes, checked against the company profile) |

Requirement IDs (such as QUOTE-3) are stable. Use them in commits, tests and pull requests.

## 1. Executive summary

**Problem.** Isovolt sells electrical insulators and busbar supports, but its product information exists only in a PDF brochure. Buyers cannot search for a part, compare sizes or ask for a price online.

**Solution.** A fast catalogue website, based on the approved Option A design, where buyers find a part by name, code or size and request a quote for it. The client manages products, page text and job openings without a developer. Job applicants can apply online.

**Success criteria**

| # | Measure | Target |
|---|---|---|
| 1 | Sizes published on the site that match the source data | 67 of 67 |
| 2 | Lighthouse mobile scores for home, product and job pages | Performance 90 or more, Accessibility 95 or more, SEO 95 or more |
| 3 | Largest Contentful Paint on a simulated mid-range phone with slow 4G | 2.5 seconds or less |
| 4 | Submitted forms that are either stored or shown to the visitor as failed | 100% |
| 5 | Private files that can be opened without signing in | 0 |
| 6 | Time for the client to add a product with 5 sizes, without help | 10 minutes or less |

There is no existing website to compare against, so the number of quote requests per month will be recorded from launch as the baseline.

## 2. User experience and functionality

### 2.1 Users

| User | Goal |
|---|---|
| **Buyer**: panel builder, contractor or purchasing officer | Find the right part, check its dimensions, ask for a price |
| **Engineer**: designs panels | Confirm dimensions and voltage, or send a drawing for advice |
| **Applicant** | See open jobs and apply with a CV |
| **Editor**: client staff | Keep products, text and jobs up to date |
| **Administrator**: client staff | Read quote requests and applications, and open attached files |

### 2.2 Pages

| Page | Route | Source |
|---|---|---|
| Home | `/` | Sanity |
| Products | `/products` | Sanity |
| Product | `/products/[slug]` | Sanity |
| About | `/about` | Sanity |
| Careers | `/careers` | Sanity |
| Job | `/careers/[slug]` | Sanity |
| Contact | `/contact` | Sanity |
| Privacy | `/privacy` | Sanity |
| Admin | `/admin` and below | MongoDB, signed-in only |
| Studio | `/studio` | Sanity Studio |
| Not found | any other route | Static, with links to Products and Contact |

The main menu is Products, Technical support (a section on the home page), Careers, Contact and a "Request a quote" button. The approved design does not show Careers, About or Privacy, so add Careers to the menu and all three to the footer in the same style.

### 2.3 Stories and acceptance criteria

#### Browse and search products

*As a buyer, I want to search and filter the catalogue so that I can find a part without reading a brochure.*

- **CAT-1** The home page and `/products` show all published products as cards with photo, name and short spec, in the editor's order.
- **CAT-2** Search matches product name, short spec, category and every part number. It ignores case, spaces, hyphens and slashes, so `co1042`, `CO-1042` and `s1506` all work.
- **CAT-3** When a search matches a part number, the card shows the matching part number and links to that size on the product page.
- **CAT-4** Results update within 100 ms of typing. Search runs in the browser on data already on the page.
- **CAT-5** Category filters are All, Insulators, Supports and clips, and Terminals and collectors. Search and filter work together.
- **CAT-6** On `/products` the search and filter are kept in the URL (`?q=&category=`), so a result can be shared and the back button works.
- **CAT-7** With no matches, the page says so and offers a link to the quote form.
- **CAT-8** With JavaScript off, all product cards are still visible and linked.

#### Check a product

*As an engineer, I want full dimensions so that I can confirm the part before ordering.*

- **PROD-1** The page shows photos, name, description, dimension drawing (if there is one), notes and the full size table.
- **PROD-2** Table columns come from the product's own `columns`, because products have different dimensions. Units appear in the header.
- **PROD-3** The table is real HTML text with proper header cells. On a phone it scrolls sideways inside its own box while the page does not.
- **PROD-4** A missing value shows as a dash. A product with no columns shows its part numbers as a list.
- **PROD-5** Each size has a "Request a quote" button that fills in the product and part number in the form.
- **PROD-6** Each size has its own link (`/products/conical-insulators#conical-insulators-co-1042`).
- **PROD-7** The same part number can appear more than once (EI-11kV, EI-33kV, CL-1116, CL-1123). Always identify a size by its `key`, and include its height in the quote so that the client can tell them apart.

#### Request a quote

*As a buyer, I want to send my requirements so that I get a price.*

- **QUOTE-1** The form is on the home page, product pages and `/contact`. Fields: name, company (optional), email, mobile (optional), message, selected parts with quantity (optional), and one file (optional).
- **QUOTE-2** The file can be PDF, JPG or PNG up to 4 MB. The form states this, and asks for CAD files to be sent by email.
- **QUOTE-3** Errors appear beside the field in plain words, are announced to screen readers, and never clear what the visitor typed.
- **QUOTE-4** The visitor sees "request received" only after the record is stored in MongoDB.
- **QUOTE-5** After storing, the server emails the client with the details and a link to the record. The file is not attached. If the email fails, the request is still kept, the visitor still sees success, and the failure is logged and shown on the record in admin.
- **QUOTE-6** Sending the same form twice, by double click or retry, creates one record.

#### See jobs and apply

*As an applicant, I want to see open jobs and send my CV.*

- **JOB-1** `/careers` lists jobs that are open and not past their closing date, newest first, with title, location and employment type.
- **JOB-2** With no open jobs, the page says so clearly.
- **JOB-3** The job page shows description, requirements, closing date and the application form.
- **JOB-4** Form fields: name, email, mobile, cover note (optional), CV and consent. The CV is required and can be PDF, DOC or DOCX up to 4 MB.
- **JOB-5** Consent is required, starts unticked and links to the privacy page. The server stores the time and the version of the privacy text.
- **JOB-6** A closed or expired job keeps its page, shows "This job is closed", has no form and is marked `noindex`. The server also refuses applications for it.
- **JOB-7** QUOTE-3 to QUOTE-6 apply to applications too.

#### Manage requests and applications

*As an administrator, I want one private place to handle everything that visitors send.*

- **ADMIN-1** Sign-in is by email and password. The main admin comes from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and only they can add or remove other admins, by creating a single-use link (valid 24 hours) that they send themselves. Admins can change their own password; changing `ADMIN_PASSWORD` resets the main one. A failed sign-in does not say which part was wrong.
- **ADMIN-2** There are two lists, quote requests and applications, newest first, 25 per page, with a status filter (new, in progress, closed).
- **ADMIN-3** The record view shows every field, its deletion date, the file name and a download button. The status can be changed.
- **ADMIN-4** Files download as attachments and are never displayed inside the site.
- **ADMIN-5** Deleting asks for confirmation, then removes the record and its file.
- **ADMIN-6** Every admin page, action and download checks the session and the account on the server.
- **ADMIN-7** Admin pages are not indexed or cached.

#### Edit the website

*As an editor, I want to change content without a developer.*

- **CMS-1** Editors can create, edit, order, publish and unpublish products, categories and jobs, and edit pages and site settings.
- **CMS-2** A published change appears on the live site within 60 seconds, without a deployment.
- **CMS-3** Studio stops an editor from publishing a product with no name, slug, category or main photo, an image with no alt text, or a size whose values do not match the product's columns.
- **CMS-4** Field labels and help text are written for a non-technical person.

### 2.4 Design requirements

- Match `design/option-a.html` for layout, spacing and tone. It is a static copy, so its search and filters do not work, and it shows only one state of each.
- Colours: navy `#17194A`, yellow `#FBC00E`, light grey `#F3F3F5`, border `#D3D4DE`, secondary text `#4A4C70`. Focus outline and error red: `#C8161D`.
- Typeface: Montserrat 400, 600, 700 and 800, loaded with `next/font`.
- Works from 360 px to 1920 px wide with no sideways page scrolling. On phones, use a menu button in place of the wrapped links in the design.
- Meets WCAG 2.2 AA. Touch targets are at least 44 px, everything works by keyboard, and focus is visible.
- Navy text on yellow is allowed. White text on yellow is not, because the contrast is too low.
- Every list, form and page has loading, empty and error states where they can occur.

### 2.5 Search engines and sharing

- **SEO-1** Every page has its own title and description, editable in Sanity.
- **SEO-2** The site has `sitemap.xml`, `robots.txt`, canonical URLs and share images.
- **SEO-3** Structured data: `Organization` on the home page, `Product` on product pages (with no invented prices or ratings), and `JobPosting` on open jobs.
- **SEO-4** `/admin`, `/studio` and preview deployments are not indexed.

### 2.6 Not in this release

- Arabic or any second language (see 4.6)
- Prices, online ordering, payment or customer accounts
- S3 or any other file store
- Accepting CAD files through the form
- Blog or news, live chat, newsletter
- Importing data from or connecting to an ERP or CRM

## 3. AI system requirements

Not applicable. The site has no AI features.

## 4. Technical specification

### 4.1 Architecture

| Part | Choice | Responsibility |
|---|---|---|
| Application | Next.js 16 (App Router), React 19, TypeScript in strict mode, Tailwind CSS 4 | Pages, forms, admin |
| Content | Sanity 7 with Studio at `/studio`, `next-sanity` 13 | Everything the public sees, including images |
| Private data | MongoDB Atlas, `mongodb` driver 7 | Requests, applications, their files, admin accounts and sessions |
| Sign-in | Own module: email and password, Node's `scrypt` | Admin access |
| Email | Resend | Quote and application alerts |
| Spam check | Cloudflare Turnstile | Both public forms |
| Hosting | Vercel, Node.js 24 | Hosting, previews, daily scheduled job |
| Tests | Vitest, Playwright | See 4.7 |

Use version 7 of the `mongodb` driver.

**Reading content.** A server component asks Sanity for published content with cache tags. When an editor publishes, Sanity calls `/api/revalidate`, which checks the signature and refreshes the matching tags. Job pages also refresh every hour so that closing dates take effect.

**Receiving a form.** The browser posts to a route handler, which checks origin and size, then the spam check, rate limit, fields and real file type. It stores the file and record in one MongoDB transaction, sends the email, then answers.

**One rule:** each fact lives in one system. Products and jobs exist only in Sanity. A request stores a copy of the product or job title as it was when sent, only for reading later.

### 4.2 Sanity content model

| Type | Fields |
|---|---|
| `category` | `name`, `slug`, `order` |
| `product` | `name`, `slug`, `category` (reference), `shortSpec`, `description` (rich text), `images[]` with alt text, `drawing` with alt text, `columns[]` {`key`, `label`, `unit`}, `sizes[]` {`key`, `partNumber`, `values[]` {`columnKey`, `value`}, `heightMm`, `thread`, `voltageAc`}, `notes[]`, `order`, `seo` |
| `job` | `title`, `slug`, `location`, `employmentType`, `description`, `requirements`, `postedAt`, `closingDate`, `isOpen`, `seo` |
| `page` | `title`, `slug`, `sections[]`, `seo` |
| `siteSettings` (single document) | company name, address, phone, WhatsApp, email, map link, social links, home page text, privacy version |

- All document types have a hidden, read-only `language` field with the value `en`, and all queries filter on it (see 4.6).
- Datasets on the [free plan](https://www.sanity.io/pricing) are public. Put nothing private in Sanity: no alert addresses, unpublished prices, CVs or customer files.
- Use two datasets, `development` and `production`.
- Seed both with `scripts/seed-sanity.ts`, which reads `data/products.json`, uploads the images and can be run again safely. `needsClientReview` is for developers: the script prints it and never uploads it.

### 4.3 MongoDB collections

| Collection | Fields | Indexes |
|---|---|---|
| `quoteRequests` | `name`, `company`, `email`, `mobile`, `message`, `items[]` {`sizeKey`, `productName`, `partNumber`, `heightMm`, `quantity`}, `fileId`, `status`, `emailStatus`, `submissionId`, `createdAt`, `expiresAt` | `submissionId` unique; `status` + `createdAt`; TTL on `expiresAt` |
| `applications` | `jobId`, `jobTitle`, `name`, `email`, `mobile`, `coverNote`, `fileId`, `consentAt`, `privacyVersion`, `status`, `emailStatus`, `submissionId`, `createdAt`, `expiresAt` | Same as above |
| `files` | `originalName`, `contentType`, `size`, `sha256`, `data` (binary), `ownerCollection`, `ownerId`, `createdAt`, `expiresAt` | `ownerId`; TTL on `expiresAt` |
| `rateLimits` | `key`, `count`, `expiresAt` | `key` unique; TTL on `expiresAt` |

- Admin sign-in uses `adminUsers`, `adminSessions` and `passwordLinks`. Passwords and tokens are stored only as hashes.
- `expiresAt` is a date with a TTL index of `expireAfterSeconds: 0`, so MongoDB deletes each document soon after that time.
- Retention comes from environment variables: applications and CVs 180 days, drawings 90 days, quote requests 365 days.
- When a file has expired but its request has not, admin shows "File deleted on (date)".
- List queries never read `files.data`.
- `scripts/create-indexes.ts` creates every index and can be run again safely.

### 4.4 Routes that accept data

| Route | Method | Purpose |
|---|---|---|
| `/api/quote-requests` | POST, multipart | Store a quote request |
| `/api/applications` | POST, multipart | Store an application |
| `/api/revalidate` | POST | Sanity webhook, signature required |
| `/admin` server actions | POST | Sign-in, account and record changes |
| `/api/admin/files/[id]` | GET | Download a file, session required |
| `/api/cron/keep-alive` | GET | Daily database check, `CRON_SECRET` required |

Public form routes answer with `201 {ok: true}` or `{ok: false, code, fieldErrors?}` using 400 (invalid), 409 (job closed), 413 (too large), 415 (wrong file type), 429 (too many attempts) or 500. Error responses never include internal details.

### 4.5 Security and privacy

- **SEC-1** Validate everything on the server with Zod, even when the browser has already checked it.
- **SEC-2** Decide a file's type from its content, not its name or the type sent by the browser. Clean file names before using them in a download header.
- **SEC-3** Limit each IP address to 5 submissions per form per hour, storing only a keyed hash of the address. Limit failed sign-ins to 5 per address per hour.
- **SEC-4** Send files with `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`.
- **SEC-5** Set a content security policy, HSTS, `Referrer-Policy` and frame protection. Studio needs its own, looser policy on `/studio` only.
- **SEC-6** Never log form contents, file contents, email addresses, tokens or connection strings.
- **SEC-7** Only variables that start with `NEXT_PUBLIC_` reach the browser. The application stops at start-up if a required variable is missing.
- **SEC-8** Uploaded files are not scanned for viruses. Admin shows a short warning beside each download.
- **SEC-9** Applicants may be in Saudi Arabia. Before launch the client must confirm the privacy text, the retention periods and where data may be stored under local data protection law.

### 4.6 Leaving room for Arabic

Do not build Arabic now. Follow these rules so that it can be added later without a rewrite:

- Keep all fixed interface text in `src/lib/copy.ts`, not inside components.
- Use logical CSS (`ms-`, `pe-`, `text-start`) and not left and right.
- Keep the `language` field and filter from 4.2. Arabic versions would be separate documents under `/ar`, and English URLs would not change.
- Choose slugs and size keys in English. They stay the same in every language.

### 4.7 Testing and quality

- **Unit tests** cover search matching, validation, file type checks, retention dates and size table rendering.
- **Integration tests** run against a real test database and cover both form routes, duplicate submissions, rate limits, file downloads without a session, and TTL index settings.
- **Browser tests** cover: search by part number, quote with a file, application with a CV, a refused 6 MB file, a closed job, admin sign-in, file download, and no sideways scrolling at 360 px. Each public page gets an automated accessibility check.
- **Data test:** the seeded dataset holds 14 products and 67 sizes that equal `data/products.json`.
- Every pull request must pass type check, lint, tests and build.

### 4.8 Environments and monitoring

- There are three environments: local, preview and production. Preview uses the `development` dataset and a separate database, and sends email only to a test address.
- Errors are reported to a monitoring service, with personal data removed.
- `.env.example` lists every variable with a one-line description.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical address |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` | Sanity connection |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Fixed date, such as `2026-12-24` |
| `SANITY_WRITE_TOKEN` | Seed script only, never set on Vercel |
| `SANITY_WEBHOOK_SECRET` | Checks `/api/revalidate` calls |
| `MONGODB_URI`, `MONGODB_DB` | Database |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Main admin's sign-in |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sending email |
| `QUOTE_ALERT_TO`, `CAREERS_ALERT_TO` | Who receives alerts |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Spam check |
| `RATE_LIMIT_SECRET` | Key for hashing IP addresses |
| `CRON_SECRET` | Protects the daily job |
| `RETENTION_APPLICATION_DAYS`, `RETENTION_DRAWING_DAYS`, `RETENTION_QUOTE_DAYS` | 180, 90, 365 |

## 5. Risks and roadmap

### 5.1 Build milestones

Each milestone is one or more pull requests. Finish its check before starting the next.

| # | Milestone | Requirements | Done when |
|---|---|---|---|
| 1 | Foundation: app, theme, header, footer, CI, environment checks | 2.4, SEC-5, SEC-7 | A preview deployment shows the header and footer at 360 px and 1360 px, and CI passes |
| 2 | Sanity types, Studio, seed script, webhook | CMS, 4.2 | The data test passes, and a published edit appears within 60 seconds |
| 3 | Home, products and product pages | CAT, PROD | Pages match the design, and searching `co1042` leads to its row |
| 4 | MongoDB, quote form, email alert | QUOTE, SEC-1 to SEC-3, SEC-6 | A request with a drawing is stored and alerted, and a 6 MB file is refused with a clear message |
| 5 | Admin | ADMIN, SEC-4, SEC-8 | Downloading a file without a session returns 401 |
| 6 | Careers and applications | JOB | Closing a job removes its form and the server refuses new applications |
| 7 | About, contact, privacy, SEO | SEO | All public pages pass the accessibility check |
| 8 | Launch | Section 1 targets | All success criteria are measured and met, and the checklist below is complete |

**Launch checklist**

- [ ] All placeholders are replaced, and every item in 6.2 marked "before launch" is answered
- [ ] Production has its own database, dataset, secrets and email domain
- [ ] The database is on a paid cluster with backups, and one restore has been tested
- [ ] The Vercel plan suits a commercial site
- [ ] The domain, HTTPS and redirects work, and the sitemap is submitted to Google
- [ ] The client has added a product and a job without help

### 5.2 After launch

- **v1.1:** Arabic, if the client wants it. Files up to 20 MB, once Vercel's [larger request limit](https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib) is out of beta.
- **v2.0:** size finder by thread and voltage, catalogue PDF made from live data, and CAD downloads, if buyers ask for them.

### 5.3 Risks

| Risk | Effect | Response |
|---|---|---|
| The free MongoDB cluster holds [0.5 GB, pauses after 30 days without connections and has only preview backups](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations.md) | Lost or refused applications | Use it for development only. The daily job prevents a pause until the paid cluster is in place |
| Vercel refuses requests over 4.5 MB by default | Large uploads fail without a clear message | Check the 4 MB limit in the browser before sending, and again on the server |
| Files stored in the database grow quickly | Higher cost | TTL deletion, plus an alert at 70% of storage. The file code sits behind one module, so it can move to another store |
| Product photos are small, cut from the PDF | Soft images on large screens | Do not show them wider than 480 px. Replace them when the client sends originals |
| The profile has errors in part data | Wrong orders | Resolve 6.2 before launch |
| The profile's introduction closely matches a competitor's website | Copied text and claims | Do not use it, including "22 years" and "leading manufacturer" |

## 6. Assumptions and open questions

### 6.1 Assumptions to confirm

Development goes ahead on these. Each can be changed at the cost shown.

| # | Assumption | If it changes |
|---|---|---|
| A1 | **CVs and drawings are stored in MongoDB, not Sanity.** This is a recommendation that has not been confirmed yet. Sanity files can be opened by [anyone who has the URL, even in a private dataset](https://www.sanity.io/docs/content-lake/keeping-your-data-safe) | Only the file module changes, but do not move them to Sanity |
| A2 | English only for this release | Follow 4.6, then add `/ar` |
| A3 | Hosting is on Vercel | Upload limit, scheduled job and previews need replacing |
| A4 | Resend, Turnstile and our own sign-in module | Each sits behind one module |
| A5 | Retention is 180, 90 and 365 days | Change the environment variables |
| A6 | Admin is part of the first release, because it is the only way to open private files | None recommended |

### 6.2 Questions for the client

None of these stops development. Use the placeholder until there is an answer.

| Question | Placeholder | Needed |
|---|---|---|
| Phone, WhatsApp and email | `[PHONE]`, `[WHATSAPP]`, `[EMAIL]` | Before launch |
| Original logo and larger product photos | Files in `design/assets/` | Before launch |
| Company text and years in business | Neutral text with no claims | Before launch |
| Are the OC parts octagonal? | "Octagonal insulators" | Before launch |
| Is TPN a terminal, not a transformer cap? | "TPN terminals" | Before launch |
| CL-1116 and CL-1123 appear in two tables, and CL-1123 has insert depth 10 and 12 | Published as in the profile | Before launch |
| EI-11kV and EI-33kV each name two sizes | Told apart by height and diameter | Before launch |
| Dimensions for earthing strip and DC clips | Part numbers only | Before launch |
| Who receives alerts and who may sign in | Developer addresses | Before launch |
| Privacy text, retention and data location | Draft text | Before launch |
| Certificates and client names | Section left out | When available |
| Arabic version | English only | Later |
