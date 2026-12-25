// What both public forms do on the server: origin, size, spam and rate limit,
// then one transaction, then the email (PRD 4.1).
import "server-only";
import type { Db, Document, ObjectId } from "mongodb";
import type { ZodError } from "zod";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { storeFile } from "@/lib/files/store";
import { MAX_FILE_BYTES } from "@/lib/files/type";
import { logger } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";
import { passesSpamCheck } from "@/lib/turnstile";
import { getDb } from "@/server/db/client";

export type Failure = "invalid" | "spam" | "job_closed" | "too_large" | "wrong_type" | "rate_limited" | "server";

const status: Record<Failure, number> = {
  invalid: 400, spam: 400, job_closed: 409, too_large: 413, wrong_type: 415, rate_limited: 429, server: 500,
};

export const fail = (code: Failure, fieldErrors?: Record<string, string>) =>
  Response.json({ ok: false, code, fieldErrors }, { status: status[code] });

export const stored = () => Response.json({ ok: true }, { status: 201 });

export const fieldErrorsOf = (error: ZodError) =>
  Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]));

export const daysAfter = (from: Date, count: number) => new Date(from.getTime() + count * 86_400_000);

export type CollectionName = "quoteRequests" | "applications";
export type EmailStatus = "pending" | "sent" | "failed";

// The file plus room for the other fields.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 200_000;

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && URL.parse(origin)?.host === request.headers.get("host");
}

/**
 * Reads the form and checks who sent it. Returns a response when there is nothing
 * more to do: a refusal, or success for a retry of a stored form (QUOTE-6).
 */
export async function receive(request: Request, form: "quote" | "application", collection: CollectionName) {
  if (!sameOrigin(request)) return fail("invalid");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("too_large");

  const data = await request.formData().catch(() => null);
  if (!data) return fail("invalid");

  const text = (name: string) => {
    const value = data.get(name);
    return typeof value === "string" ? value : "";
  };
  const upload = data.get("file");
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  if (file && file.size > MAX_FILE_BYTES) return fail("too_large", { file: copy.forms.errors.fileSize });

  const env = quoteEnv();
  const { db } = getDb();
  const submissionId = text("submissionId");
  if (submissionId && (await db.collection(collection).countDocuments({ submissionId }, { limit: 1 }))) return stored();

  if (!(await passesSpamCheck(env.TURNSTILE_SECRET_KEY, text("cf-turnstile-response"), submissionId))) {
    return fail("spam");
  }
  // Vercel sets this header itself.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!(await allowRequest(db, form, ip, env.RATE_LIMIT_SECRET))) return fail("rate_limited");

  return { text, file, submissionId };
}

type Attachment = { name: string; bytes: Uint8Array; contentType: string; expiresAt: Date };

/** The record and its file together. False when another copy of the form was stored first. */
export async function save<T extends Document & { _id: ObjectId; fileId?: ObjectId; createdAt: Date }>(
  collection: CollectionName,
  record: T,
  attachment: Attachment | null,
) {
  const { client, db } = getDb();
  try {
    await client.withSession((session) =>
      session.withTransaction(async () => {
        await (db as Db).collection(collection).insertOne(record, { session });
        if (attachment) {
          await storeFile(db, session, {
            ...attachment,
            _id: record.fileId!,
            ownerCollection: collection,
            ownerId: record._id,
            createdAt: record.createdAt,
          });
        }
      }),
    );
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}

/** The record is stored, so nothing here may report a failure (QUOTE-5). */
export async function alert(collection: CollectionName, id: ObjectId, send: () => Promise<void>) {
  const requestId = String(id);
  let emailStatus: EmailStatus = "sent";
  try {
    await send();
  } catch (error) {
    emailStatus = "failed";
    logger.error({ err: error, requestId }, "alert email failed");
  }
  await getDb()
    .db.collection(collection)
    .updateOne({ _id: id }, { $set: { emailStatus } })
    .catch((error) => logger.error({ err: error, requestId }, "email status not saved"));
  logger.info({ requestId, collection }, "form stored");
}
