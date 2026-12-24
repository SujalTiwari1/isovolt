# Isovolt website

Catalogue website for Isovolt, a maker of electrical insulators and busbar supports. Buyers find parts and request quotes, applicants apply for jobs, and the client edits content.

## Read first

- `docs/PRD.md`: what to build. Requirement IDs such as `QUOTE-3` come from here. Read the relevant section before starting a task.
- `design/option-a.html` and the two `design/option-a-*.png` files: the design the client approved. Match it. It is a static copy, so do not reuse its markup or inline styles.
- `data/products.json`: the only source for product data, checked against the client's PDF. Never retype or "fix" values. Questions about the data are in `needsClientReview`.

If the PRD and this file disagree, stop and ask.

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, Sanity 7 with `next-sanity` 13, MongoDB driver 7, Zod 4, Resend, Cloudflare Turnstile, Vitest, Playwright. Node.js 24, npm, Vercel.

- Keep `mongodb` on version 7. Admin sign-in is our own module in `src/lib/auth/`; do not add an auth library.
- Use the TypeScript and ESLint versions that `create-next-app` installs.
- Ask before adding a dependency that the PRD does not name.

These libraries change often. Check the installed version's documentation or types before using an API from memory.

## Commands

Create these scripts in milestone 1 and keep this list correct.

```bash
npm run dev            # site at :3000, Studio at :3000/studio
npm run typecheck      # route types, then tsc --noEmit
npm run lint           # eslint (Next.js 16 has no `next lint`)
npm run db:test:up     # test database in Docker, needed by npm test and test:e2e
npm test               # Vitest: unit and integration
npm test -- <path>     # one test file
npm run test:e2e       # Playwright, against the last build
npm run build
npm run db:indexes     # create MongoDB indexes, safe to run again
npm run seed           # load data/products.json into the development dataset
npm run test:data      # compare the development dataset with data/products.json
```

## Structure

```
src/app/(site)/        public pages
src/app/admin/         private pages
src/app/studio/        Sanity Studio
src/app/api/           route handlers only, with no business logic
src/components/        shared UI; SiteImage is the only image component
src/features/          catalogue, quotes, careers, admin
src/lib/env.ts         reads and checks all environment variables
src/lib/copy.ts        all fixed interface text
src/lib/files/         the only code that stores or reads private files
src/lib/auth/          accounts, sessions, password links and requireAdmin()
src/sanity/            schema types, client, queries
src/server/db/         MongoDB client and collections
scripts/               seed-sanity.ts, create-indexes.ts
tests/                 integration/ and e2e/; unit tests sit beside the code
```

## Rules that must not be broken

1. **Private data never goes into Sanity.** Sanity files are public to anyone who has the URL. CVs, drawings, quote requests, applications and alert addresses belong in MongoDB or environment variables.
2. **Products and jobs never go into MongoDB**, apart from the title copied into a request.
3. **Every admin page, action and download calls `requireAdmin()` itself.** A check in `proxy.ts` or a layout is not enough.
4. **Show success only after the record is stored.** A failed email must not lose or hide a request.
5. **Validate on the server** with Zod, and check file types from the file's content. The limit is 4 MB.
6. **Never log personal data**, tokens, file contents or connection strings.
7. **Set `expiresAt` on every request, application and file.** That is how they get deleted.
8. **Do not invent content.** No made-up phone numbers, certificates, clients, prices, reviews or years in business. Use the placeholders in PRD 6.2. Do not use the introduction from the company profile.
9. **Never use production** data, datasets or secrets for development or tests.

## Conventions

- Use server components by default. Add `"use client"` only to the smallest part that needs it.
- Log with `logger` from `src/lib/logger.ts` (Pino), never `console`, in application code. Scripts may print.
- Import `server-only` in every module that touches MongoDB, email, secrets or auth.
- Read environment variables only through `src/lib/env.ts`, and add new ones to `.env.example`.
- Identify a size by `key`, never by part number. Four part numbers are used twice.
- Read table columns from the product. Never hard-code them.
- Put fixed interface text in `src/lib/copy.ts`. Use logical classes (`ms-`, `pe-`, `text-start`), not `ml-`, `pr-` or `text-left`. This leaves room for Arabic.
- Filter every Sanity query with `language == "en"`.
- Colours and fonts come from theme tokens: navy `#17194A`, yellow `#FBC00E`. No white text on yellow.
- Avoid `any` and `@ts-ignore`. If one is unavoidable, explain it in a comment.

## Easy to get wrong

- In Next.js 16, `params`, `searchParams`, `cookies()` and `headers()` are async, and `middleware.ts` is now `proxy.ts`.
- `revalidateTag` needs a second argument. In the Sanity webhook use `revalidateTag(tag, { expire: 0 })`, so that the next visitor sees the change. Check the signature with `parseBody` from `next-sanity/webhook`.
- Leave `cacheComponents` off. Cache Sanity reads with `next: { tags }`, and add `revalidate: 3600` for jobs.
- Reuse one MongoDB client across hot reloads and requests. Never connect inside a handler.
- A TTL index works only on a real date. A string never expires.
- MongoDB transactions need a replica set, so the local test database must run as one.
- The main admin is `ADMIN_EMAIL` with `ADMIN_PASSWORD`. Store passwords only with `hashPassword` and tokens only as hashes. Every export of a `"use server"` file is public, so it checks access itself.
- Vercel rejects requests over 4.5 MB before our code runs, so check file size in the browser too.

## How to work

1. Follow the milestones in PRD 5.1 in order. Do one at a time, on a branch.
2. For work that touches several files, give a short plan first, naming the requirement IDs it covers.
3. Write tests with the code. For a bug, first write a test that fails.
4. Before saying a task is done, run `typecheck`, `lint`, the relevant tests and `build`. For UI work, also open the page at 360 px and 1360 px and compare it with the design. Report any check that you did not run or that failed.
5. Keep commits small and put the requirement ID in the message, such as `feat(quotes): refuse files over 4 MB (QUOTE-2)`.

**Ask before:** deploying to production, changing DNS, deleting or migrating data, running `seed` against `production`, changing retention periods, or changing anything in PRD 6.1.
