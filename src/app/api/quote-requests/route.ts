import { submitQuoteRequest } from "@/features/quotes/submit";

export async function POST(request: Request) {
  return submitQuoteRequest(request);
}
