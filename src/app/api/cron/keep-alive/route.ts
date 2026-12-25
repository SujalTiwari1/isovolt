import { pingDatabase } from "@/server/db/keep-alive";

export async function GET(request: Request) {
  return pingDatabase(request);
}
