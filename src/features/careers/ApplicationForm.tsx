"use client";

import Link from "next/link";
import { Field, FileField, SendButton } from "@/features/forms/fields";
import { useSubmission } from "@/features/forms/useSubmission";
import { copy } from "@/lib/copy";

const text = copy.careers;

export function ApplicationForm({ siteKey, job }: { siteKey: string; job: string }) {
  const { form, errors, setErrors, problem, state, submit, widget } = useSubmission({
    endpoint: "/api/applications",
    problems: text.problems,
    prepare: (data) => data.set("job", job),
  });

  if (state === "sent") {
    return (
      <div role="status" className="rounded-md bg-mist p-6">
        <p className="text-xl font-extrabold">{text.sentTitle}</p>
        <p className="mt-2">{text.sentBody}</p>
      </div>
    );
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-4">
      <noscript>
        <p className="font-semibold">{text.noScript}</p>
      </noscript>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form="apply" name="name" label={text.name} autoComplete="name" required error={errors.name} />
        <Field form="apply" name="email" label={text.email} type="email" autoComplete="email" required error={errors.email} />
        <Field form="apply" name="mobile" label={text.mobile} type="tel" autoComplete="tel" required error={errors.mobile} />
      </div>
      <Field form="apply" name="coverNote" label={text.coverNote} rows={4} error={errors.coverNote} />
      <FileField id="apply-file" label={text.file} hint={text.fileHint} accept=".pdf,.doc,.docx" required error={errors.file} setErrors={setErrors} />

      <div>
        <div className="flex gap-3">
          <input
            id="apply-consent"
            name="consent"
            type="checkbox"
            required
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "apply-consent-error" : undefined}
            className="mt-1 size-6 shrink-0 accent-navy"
          />
          <p>
            <label htmlFor="apply-consent">{text.consent}</label>{" "}
            <Link href="/privacy" target="_blank" className="font-semibold underline">{text.privacyLink}</Link>.
          </p>
        </div>
        {errors.consent && <p id="apply-consent-error" className="mt-1 text-[15px] font-semibold text-alert">{errors.consent}</p>}
      </div>

      {widget(siteKey)}
      {problem && <p role="alert" className="font-semibold text-alert">{problem}</p>}
      <SendButton sending={state === "sending"} label={text.send} />
    </form>
  );
}
