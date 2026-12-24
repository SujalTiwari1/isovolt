// The alert to the client (QUOTE-5). The file is never attached.
import "server-only";
import { Resend } from "resend";
import type { quoteEnv } from "@/lib/env";
import type { QuoteRequest } from "./submit";

export async function sendQuoteAlert(env: ReturnType<typeof quoteEnv>, request: QuoteRequest) {
  const parts = request.items.map(
    (item) =>
      `- ${item.productName}, ${item.partNumber}` +
      (item.heightMm ? `, height ${item.heightMm} mm` : "") +
      (item.quantity ? `, quantity ${item.quantity}` : ""),
  );
  const text = [
    `Name: ${request.name}`,
    `Company: ${request.company || "-"}`,
    `Email: ${request.email}`,
    `Mobile: ${request.mobile || "-"}`,
    "",
    "Message:",
    request.message,
    ...(parts.length ? ["", "Parts:", ...parts] : []),
    ...(request.fileId ? ["", "A file was attached. Open the record to download it."] : []),
    "",
    new URL(`/admin/quote-requests/${request._id}`, env.NEXT_PUBLIC_SITE_URL).href,
  ].join("\n");

  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({
    from: env.EMAIL_FROM,
    to: env.QUOTE_ALERT_TO.split(",").map((address) => address.trim()),
    replyTo: request.email,
    subject: "New quote request",
    text,
  });
  // The error can quote addresses, so only its name is passed on.
  if (error) throw new Error(`Resend: ${error.name}`);
}
