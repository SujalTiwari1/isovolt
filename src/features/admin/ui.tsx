import { copy } from "@/lib/copy";
import type { Status } from "./records";

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" }).format(date);

export const heading = "text-3xl font-extrabold";
export const card = "rounded-lg border border-line bg-white p-5 sm:p-6";
export const secondaryButton = "min-h-11 cursor-pointer rounded border-[1.5px] border-navy bg-white px-5 font-semibold";

const statusColours: Record<Status, string> = {
  new: "bg-yellow text-navy",
  "in progress": "bg-navy text-white",
  closed: "border border-line bg-mist text-muted",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-semibold whitespace-nowrap ${statusColours[status]}`}>
      {copy.admin.statuses[status]}
    </span>
  );
}

/** Centres the sign-in and set-password forms. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`mx-auto mt-6 w-full max-w-md ${card}`}>
      <h1 className={`${heading} mb-6`}>{title}</h1>
      {children}
    </div>
  );
}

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
