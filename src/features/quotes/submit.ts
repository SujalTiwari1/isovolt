// Receives a quote request: origin, size, spam, rate limit, fields, file type,
// then one transaction, then the email (PRD 4.1).
import "server-only";
import { ObjectId } from "mongodb";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { storeFile } from "@/lib/files/store";
import { detectDrawingType, MAX_FILE_BYTES } from "@/lib/files/type";
import { logger } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";
import { passesSpamCheck } from "@/lib/turnstile";
import { getSizesByKeys } from "@/sanity/queries";
import { getDb } from "@/server/db/client";
import { sendQuoteAlert } from "./email";
import { quoteSchema } from "./schema";

export type QuoteRequest = {
  _id: ObjectId;
  name: string;
  company: string;
  email: string;
  mobile: string;
  message: string;
  items: { sizeKey: string; productName: string; partNumber: string; heightMm?: number; quantity?: number }[];
  fileId?: ObjectId;
  status: "new" | "in progress" | "closed";
  emailStatus: "pending" | "sent" | "failed";
  submissionId: string;
  createdAt: Date;
  expiresAt: Date;
};

type Failure = "invalid" | "spam" | "too_large" | "wrong_type" | "rate_limited" | "server";

const status: Record<Failure, number> = {
  invalid: 400, spam: 400, too_large: 413, wrong_type: 415, rate_limited: 429, server: 500,
};

const fail = (code: Failure, fieldErrors?: Record<string, string>) =>
  Response.json({ ok: false, code, fieldErrors }, { status: status[code] });

const stored = () => Response.json({ ok: true }, { status: 201 });

// The file plus room for the other fields.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 200_000;

const days = (from: Date, count: number) => new Date(from.getTime() + count * 86_400_000);

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && URL.parse(origin)?.host === request.headers.get("host");
}

export async function submitQuoteRequest(request: Request): Promise<Response> {
  try {
    if (!sameOrigin(request)) return fail("invalid");
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("too_large");

    const form = await request.formData().catch(() => null);
    if (!form) return fail("invalid");

    const text = (name: string) => {
      const value = form.get(name);
      return typeof value === "string" ? value : "";
    };
    const upload = form.get("file");
    const file = upload instanceof File && upload.size > 0 ? upload : null;
    if (file && file.size > MAX_FILE_BYTES) return fail("too_large", { file: copy.quote.errors.fileSize });

    const env = quoteEnv();
    const { client, db } = getDb();
    const requests = db.collection<QuoteRequest>("quoteRequests");
    const submissionId = text("submissionId");

    // A retry of a stored request succeeds without a second record (QUOTE-6).
    if (submissionId && (await requests.countDocuments({ submissionId }, { limit: 1 }))) return stored();

    if (!(await passesSpamCheck(env.TURNSTILE_SECRET_KEY, text("cf-turnstile-response"), submissionId))) {
      return fail("spam");
    }
    // Vercel sets this header itself.
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    if (!(await allowRequest(db, "quote", ip, env.RATE_LIMIT_SECRET))) return fail("rate_limited");

    const parsed = quoteSchema.safeParse({
      submissionId,
      name: text("name"),
      company: text("company"),
      email: text("email"),
      mobile: text("mobile"),
      message: text("message"),
      items: text("items"),
    });
    if (!parsed.success) {
      return fail(
        "invalid",
        Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])),
      );
    }

    // Names and part numbers come from Sanity, never from the browser.
    const wanted = parsed.data.items;
    const sizes = wanted.length ? await getSizesByKeys(wanted.map((item) => item.sizeKey)) : [];
    const items: QuoteRequest["items"] = [];
    for (const { sizeKey, quantity } of wanted) {
      const size = sizes.find((candidate) => candidate.sizeKey === sizeKey);
      if (!size) return fail("invalid", { items: copy.quote.errors.items });
      items.push({ ...size, ...(quantity && { quantity }) });
    }

    const bytes = file ? new Uint8Array(await file.arrayBuffer()) : null;
    const contentType = bytes ? detectDrawingType(bytes) : null;
    if (bytes && !contentType) return fail("wrong_type", { file: copy.quote.errors.fileType });

    const createdAt = new Date();
    const record: QuoteRequest = {
      ...parsed.data,
      _id: new ObjectId(),
      items,
      ...(file && { fileId: new ObjectId() }),
      status: "new",
      emailStatus: "pending",
      createdAt,
      expiresAt: days(createdAt, env.RETENTION_QUOTE_DAYS),
    };

    try {
      await client.withSession((session) =>
        session.withTransaction(async () => {
          await requests.insertOne(record, { session });
          if (file && bytes && contentType) {
            await storeFile(db, session, {
              _id: record.fileId!,
              name: file.name,
              bytes,
              contentType,
              ownerCollection: "quoteRequests",
              ownerId: record._id,
              createdAt,
              expiresAt: days(createdAt, env.RETENTION_DRAWING_DAYS),
            });
          }
        }),
      );
    } catch (error) {
      // The same submission arrived twice at once and the other copy won.
      if ((error as { code?: number }).code === 11000) return stored();
      throw error;
    }

    // The request is stored, so nothing below may report a failure.
    let emailStatus: QuoteRequest["emailStatus"] = "sent";
    try {
      await sendQuoteAlert(env, record);
    } catch (error) {
      emailStatus = "failed";
      logger.error({ err: error, requestId: String(record._id) }, "quote alert email failed");
    }
    await requests
      .updateOne({ _id: record._id }, { $set: { emailStatus } })
      .catch((error) => logger.error({ err: error, requestId: String(record._id) }, "email status not saved"));

    logger.info({ requestId: String(record._id) }, "quote request stored");
    return stored();
  } catch (error) {
    logger.error({ err: error }, "quote request failed");
    return fail("server");
  }
}
