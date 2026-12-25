// Receives a quote request: the shared checks, then fields, parts and file type.
import "server-only";
import { ObjectId } from "mongodb";
import { alert, daysAfter, fail, fieldErrorsOf, receive, save, stored, type EmailStatus } from "@/features/forms/intake";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { detectDrawingType } from "@/lib/files/type";
import { logger } from "@/lib/logger";
import { getSizesByKeys } from "@/sanity/queries";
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
  emailStatus: EmailStatus;
  submissionId: string;
  createdAt: Date;
  expiresAt: Date;
};

export async function submitQuoteRequest(request: Request): Promise<Response> {
  try {
    const received = await receive(request, "quote", "quoteRequests");
    if (received instanceof Response) return received;
    const { text, file, submissionId } = received;

    const parsed = quoteSchema.safeParse({
      submissionId,
      name: text("name"),
      company: text("company"),
      email: text("email"),
      mobile: text("mobile"),
      message: text("message"),
      items: text("items"),
    });
    if (!parsed.success) return fail("invalid", fieldErrorsOf(parsed.error));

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

    const env = quoteEnv();
    const createdAt = new Date();
    const record: QuoteRequest = {
      ...parsed.data,
      _id: new ObjectId(),
      items,
      ...(file && { fileId: new ObjectId() }),
      status: "new",
      emailStatus: "pending",
      createdAt,
      expiresAt: daysAfter(createdAt, env.RETENTION_QUOTE_DAYS),
    };
    const attachment =
      file && bytes && contentType
        ? { name: file.name, bytes, contentType, expiresAt: daysAfter(createdAt, env.RETENTION_DRAWING_DAYS) }
        : null;

    if (await save("quoteRequests", record, attachment)) {
      await alert("quoteRequests", record._id, () => sendQuoteAlert(record));
    }
    return stored();
  } catch (error) {
    logger.error({ err: error }, "quote request failed");
    return fail("server");
  }
}
