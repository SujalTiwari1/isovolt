// The alert to the client (QUOTE-5).
import "server-only";
import { sendAlert } from "@/features/forms/email";
import { quoteEnv } from "@/lib/env";
import type { QuoteRequest } from "./submit";

export function sendQuoteAlert(request: QuoteRequest) {
  const parts = request.items.map(
    (item) =>
      `- ${item.productName}, ${item.partNumber}` +
      (item.heightMm ? `, height ${item.heightMm} mm` : "") +
      (item.quantity ? `, quantity ${item.quantity}` : ""),
  );
  return sendAlert({
    to: quoteEnv().QUOTE_ALERT_TO,
    replyTo: request.email,
    subject: "New quote request",
    path: `/admin/quote-requests/${request._id}`,
    lines: [
      `Name: ${request.name}`,
      `Company: ${request.company || "-"}`,
      `Email: ${request.email}`,
      `Mobile: ${request.mobile || "-"}`,
      "",
      "Message:",
      request.message,
      ...(parts.length ? ["", "Parts:", ...parts] : []),
      ...(request.fileId ? ["", "A file was attached. Open the record to download it."] : []),
    ],
  });
}
