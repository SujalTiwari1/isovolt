import { copy } from "@/lib/copy";

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" }).format(date);

export const heading = "text-3xl font-extrabold";

/** A second click is needed before anything is removed. Works without JavaScript. */
export function Confirm({ label, question, children }: { label: string; question: string; children: React.ReactNode }) {
  return (
    <details>
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-alert underline">{label}</summary>
      <p className="my-2">{question}</p>
      {children}
    </details>
  );
}

export const dangerButton = "min-h-11 cursor-pointer rounded bg-alert px-5 font-bold text-white";
export const confirmLabel = copy.admin.confirm;
