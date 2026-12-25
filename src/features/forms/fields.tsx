"use client";

import { copy } from "@/lib/copy";
import { MAX_FILE_BYTES } from "@/lib/files/type";

export const input =
  "mt-1.5 block w-full rounded border border-[#8a8ca8] bg-white px-3.5 py-3 text-base aria-invalid:border-alert aria-invalid:border-2";

const errorText = "mt-1 text-[15px] font-semibold text-alert";

export function Field(props: {
  form: string;
  name: string;
  label: string;
  error?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  rows?: number;
}) {
  const { form, name, label, error, rows, ...rest } = props;
  const id = `${form}-${name}`;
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
      {error && <p id={`${id}-error`} className={errorText}>{error}</p>}
    </div>
  );
}

export function FileField(props: {
  id: string;
  label: string;
  hint: string;
  accept: string;
  error?: string;
  required?: boolean;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}) {
  const { id, error } = props;
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-semibold">{props.label}</label>
      <input
        id={id}
        name="file"
        type="file"
        accept={props.accept}
        required={props.required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        onChange={(event) => {
          const size = event.target.files?.[0]?.size ?? 0;
          // An empty message clears the error.
          props.setErrors((current) => ({ ...current, file: size > MAX_FILE_BYTES ? copy.forms.errors.fileSize : "" }));
        }}
        className="mt-1.5 block w-full text-base file:me-3 file:min-h-11 file:cursor-pointer file:rounded file:border-[1.5px] file:border-solid file:border-navy file:px-4 file:font-semibold"
      />
      <p id={`${id}-hint`} className="mt-1 text-[15px] text-muted">{props.hint}</p>
      {error && <p id={`${id}-error`} className={errorText}>{error}</p>}
    </div>
  );
}

export function SendButton({ sending, label }: { sending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={sending}
      className="min-h-[50px] cursor-pointer justify-self-start rounded bg-navy px-7 font-bold text-white disabled:cursor-wait disabled:opacity-60"
    >
      {sending ? copy.quote.sending : label}
    </button>
  );
}
