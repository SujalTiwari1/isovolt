// Alerts to the client. A file is never attached.
import "server-only";
import { Resend } from "resend";
import { quoteEnv } from "@/lib/env";

type Alert = { to: string; replyTo: string; subject: string; lines: string[]; path: string };

export async function sendAlert({ to, replyTo, subject, lines, path }: Alert) {
  const env = quoteEnv();
  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({
    from: env.EMAIL_FROM,
    to: to.split(",").map((address) => address.trim()),
    replyTo,
    subject,
    text: [...lines, "", new URL(path, env.NEXT_PUBLIC_SITE_URL).href].join("\n"),
  });
  // The error can quote addresses, so only its name is passed on.
  if (error) throw new Error(`Resend: ${error.name}`);
}
