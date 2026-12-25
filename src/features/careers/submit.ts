// Receives a job application: the shared checks, then the job, fields and CV type.
import "server-only";
import { ObjectId } from "mongodb";
import { sendAlert } from "@/features/forms/email";
import { alert, daysAfter, fail, fieldErrorsOf, receive, save, stored, type EmailStatus } from "@/features/forms/intake";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { detectCvType } from "@/lib/files/type";
import { logger } from "@/lib/logger";
import { getJobForApplication, getPrivacyVersion } from "@/sanity/queries";
import { isJobOpen } from "./jobs";
import { applicationSchema } from "./schema";

export type Application = {
  _id: ObjectId;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  mobile: string;
  coverNote: string;
  fileId: ObjectId;
  consentAt: Date;
  privacyVersion: string;
  status: "new" | "in progress" | "closed";
  emailStatus: EmailStatus;
  submissionId: string;
  createdAt: Date;
  expiresAt: Date;
};

export async function submitApplication(request: Request): Promise<Response> {
  try {
    const received = await receive(request, "application", "applications");
    if (received instanceof Response) return received;
    const { text, file, submissionId } = received;

    // Read fresh, so that a job just closed is already refused (JOB-6).
    const job = await getJobForApplication(text("job"));
    if (!job || !isJobOpen(job)) return fail("job_closed");

    const parsed = applicationSchema.safeParse({
      submissionId,
      name: text("name"),
      email: text("email"),
      mobile: text("mobile"),
      coverNote: text("coverNote"),
      consent: text("consent"),
    });
    const missingFile = file ? undefined : { file: copy.careers.errors.file };
    if (!parsed.success || missingFile) {
      return fail("invalid", { ...(parsed.success ? {} : fieldErrorsOf(parsed.error)), ...missingFile });
    }

    const bytes = new Uint8Array(await file!.arrayBuffer());
    const contentType = detectCvType(bytes);
    if (!contentType) return fail("wrong_type", { file: copy.careers.errors.fileType });

    const env = quoteEnv();
    const createdAt = new Date();
    const expiresAt = daysAfter(createdAt, env.RETENTION_APPLICATION_DAYS);
    // The tick itself is stored as the time it was given.
    const { name, email, mobile, coverNote } = parsed.data;
    const record: Application = {
      submissionId,
      name,
      email,
      mobile,
      coverNote,
      _id: new ObjectId(),
      jobId: job.id,
      jobTitle: job.title,
      fileId: new ObjectId(),
      consentAt: createdAt,
      privacyVersion: await getPrivacyVersion(),
      status: "new",
      emailStatus: "pending",
      createdAt,
      expiresAt,
    };

    if (await save("applications", record, { name: file!.name, bytes, contentType, expiresAt })) {
      await alert("applications", record._id, () =>
        sendAlert({
          to: env.CAREERS_ALERT_TO || env.QUOTE_ALERT_TO,
          replyTo: record.email,
          subject: "New job application",
          path: `/admin/applications/${record._id}`,
          lines: [
            `Job: ${record.jobTitle}`,
            `Name: ${record.name}`,
            "",
            "A CV was attached. Open the record to read the details and download it.",
          ],
        }),
      );
    }
    return stored();
  } catch (error) {
    logger.error({ err: error }, "job application failed");
    return fail("server");
  }
}
