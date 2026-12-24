// Server-side validation (SEC-1).
import { z } from "zod";
import { copy } from "@/lib/copy";

const { errors } = copy.quote;

const items = z
  .array(z.object({ sizeKey: z.string().max(100), quantity: z.number().int().min(1).max(1_000_000).optional() }))
  .max(30);

export const quoteSchema = z.object({
  submissionId: z.uuid(),
  name: z.string().trim().min(1, errors.name).max(100, errors.tooLong),
  company: z.string().trim().max(100, errors.tooLong),
  email: z.string().trim().max(200, errors.tooLong).pipe(z.email(errors.email)),
  mobile: z.string().trim().max(30, errors.tooLong),
  message: z.string().trim().min(1, errors.message).max(5000, errors.tooLong),
  items: z
    .string()
    .transform((value, context) => {
      try {
        return JSON.parse(value || "[]") as unknown;
      } catch {
        context.addIssue({ code: "custom", message: errors.items });
        return z.NEVER;
      }
    })
    .pipe(items),
});
