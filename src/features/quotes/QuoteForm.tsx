"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { MAX_FILE_BYTES } from "@/lib/files/type";

export type QuoteChoice = { sizeKey: string; label: string };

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

type Props = {
  siteKey: string;
  /** Sizes the visitor can add, on a product page. */
  choices?: QuoteChoice[];
  /** The size picked with a "Request a quote" button (PROD-5). */
  selected?: QuoteChoice[];
};

const text = copy.quote;
/** The spam check needs a few seconds. Sending without its token would fail. */
async function spamToken(form: HTMLFormElement, timeout = 10_000) {
  const read = () => form.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value ?? "";
  const end = Date.now() + timeout;
  while (!read() && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 200));
  return read();
}

const input =
  "mt-1.5 block w-full rounded border border-[#8a8ca8] bg-white px-3.5 py-3 text-base aria-invalid:border-alert aria-invalid:border-2";

function Field(props: {
  name: string;
  label: string;
  error?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  rows?: number;
}) {
  const { name, label, error, rows, ...rest } = props;
  const id = `quote-${name}`;
  const shared = {
    id,
    name,
    className: input,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-semibold">{label}</label>
      {rows ? <textarea {...shared} rows={rows} required={rest.required} /> : <input {...shared} {...rest} />}
      {error && <p id={`${id}-error`} className="mt-1 text-[15px] font-semibold text-alert">{error}</p>}
    </div>
  );
}

export function QuoteForm({ siteKey, choices = [], selected = [] }: Props) {
  const [items, setItems] = useState<(QuoteChoice & { quantity: string })[]>(
    selected.map((choice) => ({ ...choice, quantity: "" })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [scriptReady, setScriptReady] = useState(false);
  const [submissionId, setSubmissionId] = useState("");
  const widgetBox = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!scriptReady || !widgetBox.current || !window.turnstile) return;
    const id = window.turnstile.render(widgetBox.current, { sitekey: siteKey });
    widget.current = id;
    return () => window.turnstile?.remove(id);
  }, [scriptReady, siteKey]);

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
      setErrors({ file: text.errors.fileSize });
      return;
    }
    // The same ID is kept for retries, so one form makes one record.
    const id = submissionId || crypto.randomUUID();
    setSubmissionId(id);
    data.set("submissionId", id);
    data.set(
      "items",
      JSON.stringify(items.map((item) => ({ sizeKey: item.sizeKey, quantity: Number(item.quantity) || undefined }))),
    );

    setState("sending");
    data.set("cf-turnstile-response", await spamToken(element));
    try {
      const response = await fetch("/api/quote-requests", { method: "POST", body: data });
      const result = await response.json();
      if (response.status === 201 && result.ok) {
        setState("sent");
        return;
      }
      setErrors(result.fieldErrors ?? {});
      if (!result.fieldErrors) setProblem(text.problems[result.code as keyof typeof text.problems] ?? text.problems.server);
    } catch {
      setProblem(text.problems.server);
    }
    setState("idle");
    if (widget.current) window.turnstile?.reset(widget.current);
  }

  if (state === "sent") {
    return (
      <div role="status" className="rounded-md bg-mist p-6">
        <p className="text-xl font-extrabold">{text.sentTitle}</p>
        <p className="mt-2">{text.sentBody}</p>
      </div>
    );
  }

  const available = choices.filter((choice) => !items.some((item) => item.sizeKey === choice.sizeKey));

  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-4">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setScriptReady(true)}
      />
      <noscript>
        <p className="font-semibold">{text.noScript}</p>
      </noscript>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label={text.name} autoComplete="name" required error={errors.name} />
        <Field name="company" label={text.company} autoComplete="organization" error={errors.company} />
        <Field name="email" label={text.email} type="email" autoComplete="email" required error={errors.email} />
        <Field name="mobile" label={text.mobile} type="tel" autoComplete="tel" error={errors.mobile} />
      </div>

      {(items.length > 0 || choices.length > 0) && (
        <fieldset aria-describedby={errors.items ? "quote-items-error" : undefined}>
          <legend className="text-[15px] font-semibold">{text.parts}</legend>
          <ul>
            {items.map((item) => (
              <li key={item.sizeKey} className="mt-2 flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1 basis-40 font-bold break-words">{item.label}</span>
                <label className="flex items-center gap-2 text-[15px]">
                  {text.quantity}
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={item.quantity}
                    onChange={(event) =>
                      setItems(items.map((i) => (i.sizeKey === item.sizeKey ? { ...i, quantity: event.target.value } : i)))
                    }
                    className="min-h-11 w-24 rounded border border-[#8a8ca8] px-3 text-base"
                  />
                </label>
                <button
                  type="button"
                  aria-label={`${text.remove}: ${item.label}`}
                  onClick={() => setItems(items.filter((i) => i.sizeKey !== item.sizeKey))}
                  className="min-h-11 cursor-pointer px-2 text-[15px] underline"
                >
                  {text.remove}
                </button>
              </li>
            ))}
          </ul>
          {available.length > 0 && (
            <label className="mt-2 block text-[15px]">
              {text.addPart}
              <select
                value=""
                onChange={(event) => {
                  const choice = choices.find((c) => c.sizeKey === event.target.value);
                  if (choice) setItems([...items, { ...choice, quantity: "" }]);
                }}
                className={input}
              >
                <option value="">{text.choosePart}</option>
                {available.map((choice) => (
                  <option key={choice.sizeKey} value={choice.sizeKey}>{choice.label}</option>
                ))}
              </select>
            </label>
          )}
          {errors.items && <p id="quote-items-error" className="mt-1 font-semibold text-alert">{errors.items}</p>}
        </fieldset>
      )}

      <Field name="message" label={text.message} rows={4} required error={errors.message} />

      <div>
        <label htmlFor="quote-file" className="block text-[15px] font-semibold">{text.file}</label>
        <input
          id="quote-file"
          name="file"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          aria-invalid={errors.file ? true : undefined}
          aria-describedby={errors.file ? "quote-file-hint quote-file-error" : "quote-file-hint"}
          onChange={(event) => {
            const size = event.target.files?.[0]?.size ?? 0;
            // An empty message clears the error.
            setErrors((current) => ({ ...current, file: size > MAX_FILE_BYTES ? text.errors.fileSize : "" }));
          }}
          className="mt-1.5 block w-full text-base file:me-3 file:min-h-11 file:cursor-pointer file:rounded file:border-[1.5px] file:border-solid file:border-navy file:px-4 file:font-semibold"
        />
        <p id="quote-file-hint" className="mt-1 text-[15px] text-muted">{text.fileHint}</p>
        {errors.file && <p id="quote-file-error" className="mt-1 text-[15px] font-semibold text-alert">{errors.file}</p>}
      </div>

      {/* The height of the spam check, so that the button does not jump when it appears. */}
      <div ref={widgetBox} className="min-h-[65px]" />
      {problem && <p role="alert" className="font-semibold text-alert">{problem}</p>}
      <button
        type="submit"
        disabled={state === "sending"}
        className="min-h-[50px] cursor-pointer justify-self-start rounded bg-navy px-7 font-bold text-white disabled:cursor-wait disabled:opacity-60"
      >
        {state === "sending" ? text.sending : text.send}
      </button>
    </form>
  );
}
