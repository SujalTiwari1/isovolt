// The only place that reads environment variables. next.config.ts and scripts
// import this file, so it uses no path aliases and no `server-only`.
import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SANITY_PROJECT_ID: z.string().regex(/^[a-z0-9-]+$/),
  NEXT_PUBLIC_SANITY_DATASET: z.string().regex(/^[a-z0-9_-]+$/),
  NEXT_PUBLIC_SANITY_API_VERSION: z.iso.date(),
});

const seedSchema = publicSchema.extend({
  SANITY_WRITE_TOKEN: z.string().min(1),
});

const serverSchema = z.object({
  SANITY_WEBHOOK_SECRET: z.string().min(1),
});

const retention = (days: number) => z.coerce.number().int().positive().default(days);

const quoteSchema = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
  MONGODB_DB: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(1),
  QUOTE_ALERT_TO: z.string().min(1),
  // Job applications go to the quote address when this is empty.
  CAREERS_ALERT_TO: z.string().optional(),
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  RATE_LIMIT_SECRET: z.string().min(1),
  RETENTION_QUOTE_DAYS: retention(365),
  RETENTION_DRAWING_DAYS: retention(90),
  RETENTION_APPLICATION_DAYS: retention(180),
});

const adminSchema = z.object({
  ADMIN_EMAIL: z.email(),
  ADMIN_PASSWORD: z.string().min(12).max(200),
});

type Source = Record<string, string | undefined>;

function parse<T extends z.ZodType>(schema: T, source: Source): z.output<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  // Names only: a value could be a secret.
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`Missing or invalid environment variables: ${names.join(", ")}. See .env.example.`);
}

export const parsePublicEnv = (source: Source) => parse(publicSchema, source);
export const parseServerEnv = (source: Source) => parse(serverSchema, source);
export const parseQuoteEnv = (source: Source) => parse(quoteSchema, source);
export const parseAdminEnv = (source: Source) => parse(adminSchema, source);
export const parseSeedEnv = (source: Source) => parse(seedSchema, source);

/** Safe in the browser. Each name is written out so that Next.js can inline it. */
export function publicEnv() {
  return parsePublicEnv({
    NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET,
    NEXT_PUBLIC_SANITY_API_VERSION: process.env.NEXT_PUBLIC_SANITY_API_VERSION,
  });
}

/** Server secrets. Never call this from browser code. */
export const serverEnv = () => parseServerEnv(process.env);

/** Database, email and spam check. Server only. */
export const quoteEnv = () => parseQuoteEnv(process.env);

/** The main admin's sign-in. Server only. */
export const adminEnv = () => parseAdminEnv(process.env);

/** For scripts/seed-sanity.ts only. */
export const seedEnv = () => parseSeedEnv(process.env);

/** The public address, used for canonical links, the sitemap and emails. */
export const siteUrl = () => z.url().parse(process.env.NEXT_PUBLIC_SITE_URL);

/** Vercel sends it with the daily job. Without it, the job is refused. */
export const cronSecret = () => process.env.CRON_SECRET || "";

/** Vercel sets this. Previews are not indexed. */
export const isPreview = () => process.env.VERCEL_ENV === "preview";

export const isDevelopment = () => process.env.NODE_ENV === "development";
export const isNodeRuntime = () => process.env.NEXT_RUNTIME === "nodejs";
export const logLevel = () => process.env.LOG_LEVEL || (isDevelopment() ? "debug" : "info");
