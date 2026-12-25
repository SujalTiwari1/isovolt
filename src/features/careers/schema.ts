// Server-side validation (SEC-1).
import { z } from "zod";
import { copy } from "@/lib/copy";

const { errors } = copy.careers;
const tooLong = copy.forms.errors.tooLong;

export const applicationSchema = z.object({
  submissionId: z.uuid(),
  name: z.string().trim().min(1, errors.name).max(100, tooLong),
  email: z.string().trim().max(200, tooLong).pipe(z.email(errors.email)),
  mobile: z.string().trim().min(1, errors.mobile).max(30, tooLong),
  coverNote: z.string().trim().max(5000, tooLong),
  // The box starts unticked, and only a tick sends "on" (JOB-5).
  consent: z.literal("on", { error: errors.consent }),
});
