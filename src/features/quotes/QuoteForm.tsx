"use client";

import { useState } from "react";
import { Field, FileField, input, SendButton } from "@/features/forms/fields";
import { useSubmission } from "@/features/forms/useSubmission";
import { copy } from "@/lib/copy";

export type QuoteChoice = { sizeKey: string; label: string };

type Props = {
  siteKey: string;
  /** Sizes the visitor can add, on a product page. */
  choices?: QuoteChoice[];
  /** The size picked with a "Request a quote" button (PROD-5). */
  selected?: QuoteChoice[];
};

const text = copy.quote;

export function QuoteForm({ siteKey, choices = [], selected = [] }: Props) {
  const [items, setItems] = useState<(QuoteChoice & { quantity: string })[]>(
    selected.map((choice) => ({ ...choice, quantity: "" })),
  );
  const { form, errors, setErrors, problem, state, submit, widget } = useSubmission({
    endpoint: "/api/quote-requests",
    problems: text.problems,
    prepare: (data) =>
      data.set(
        "items",
        JSON.stringify(items.map((item) => ({ sizeKey: item.sizeKey, quantity: Number(item.quantity) || undefined }))),
      ),
  });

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
      <noscript>
        <p className="font-semibold">{text.noScript}</p>
      </noscript>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field form="quote" name="name" label={text.name} autoComplete="name" required error={errors.name} />
        <Field form="quote" name="company" label={text.company} autoComplete="organization" error={errors.company} />
        <Field form="quote" name="email" label={text.email} type="email" autoComplete="email" required error={errors.email} />
        <Field form="quote" name="mobile" label={text.mobile} type="tel" autoComplete="tel" error={errors.mobile} />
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

      <Field form="quote" name="message" label={text.message} rows={4} required error={errors.message} />

      <FileField id="quote-file" label={text.file} hint={text.fileHint} accept=".pdf,.jpg,.jpeg,.png" error={errors.file} setErrors={setErrors} />

      {widget(siteKey)}
      {problem && <p role="alert" className="font-semibold text-alert">{problem}</p>}
      <SendButton sending={state === "sending"} label={text.send} />
    </form>
  );
}
