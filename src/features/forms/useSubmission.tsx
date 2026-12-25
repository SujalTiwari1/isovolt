"use client";

// Sends a public form: spam check, one ID for retries, errors and states.
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { MAX_FILE_BYTES } from "@/lib/files/type";

type Turnstile = {
  render: (element: HTMLElement, options: { sitekey: string }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/** The spam check needs a few seconds. Sending without its token would fail. */
async function spamToken(form: HTMLFormElement, timeout = 10_000) {
  const read = () => form.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value ?? "";
  const end = Date.now() + timeout;
  while (!read() && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 200));
  return read();
}

function SpamCheck({ siteKey, onReady }: { siteKey: string; onReady: (id: string) => void }) {
  const [scriptReady, setScriptReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scriptReady || !box.current || !window.turnstile) return;
    const id = window.turnstile.render(box.current, { sitekey: siteKey });
    onReady(id);
    return () => window.turnstile?.remove(id);
  }, [scriptReady, siteKey, onReady]);

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        // Both are needed. A form that appears while the script is still loading,
        // after moving between pages, is only told through onLoad.
        onLoad={() => setScriptReady(true)}
        onReady={() => setScriptReady(true)}
      />
      {/* The height of the spam check, so that the button does not jump when it appears. */}
      <div ref={box} className="min-h-[65px]" />
    </>
  );
}

type Options = {
  endpoint: string;
  problems: Record<string, string>;
  /** Adds fields that are not plain inputs. */
  prepare?: (data: FormData) => void;
};

export function useSubmission({ endpoint, problems, prepare }: Options) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [submissionId, setSubmissionId] = useState("");
  const widgetId = useRef<string | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);
  const [remember] = useState(() => (id: string) => {
    widgetId.current = id;
  });

  // Move to the first wrong field, which also announces its message.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [errors]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setProblem("");

    const element = event.currentTarget;
    const data = new FormData(element);
    const file = data.get("file");
    if (file instanceof File && file.size > MAX_FILE_BYTES) {
      setErrors({ file: copy.forms.errors.fileSize });
      return;
    }
    // The same ID is kept for retries, so one form makes one record.
    const id = submissionId || crypto.randomUUID();
    setSubmissionId(id);
    data.set("submissionId", id);
    prepare?.(data);

    setState("sending");
    data.set("cf-turnstile-response", await spamToken(element));
    try {
      const response = await fetch(endpoint, { method: "POST", body: data });
      const result = await response.json();
      if (response.status === 201 && result.ok) {
        setState("sent");
        return;
      }
      setErrors(result.fieldErrors ?? {});
      if (!result.fieldErrors) setProblem(problems[result.code] ?? problems.server);
    } catch {
      setProblem(problems.server);
    }
    setState("idle");
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  }

  const widget = (siteKey: string) => <SpamCheck siteKey={siteKey} onReady={remember} />;

  return { form, errors, setErrors, problem, state, submit, widget };
}
