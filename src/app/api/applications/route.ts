import { submitApplication } from "@/features/careers/submit";

export async function POST(request: Request) {
  return submitApplication(request);
}
