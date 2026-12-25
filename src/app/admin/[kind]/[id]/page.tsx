import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteAction, setStatusAction } from "@/features/admin/actions";
import { getRecord, isKind, statuses } from "@/features/admin/records";
import { card, Confirm, confirmLabel, dangerButton, formatDate, heading, secondaryButton, StatusBadge } from "@/features/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";

const text = copy.admin;

export default async function RecordPage({ params }: PageProps<"/admin/[kind]/[id]">) {
  await requireAdmin();
  const { kind, id } = await params;
  if (!isKind(kind)) notFound();
  const found = await getRecord(kind, id);
  if (!found) notFound();
  const { record, file } = found;

  // Files are kept for a shorter time than the request itself.
  const env = quoteEnv();
  const fileDays = kind === "applications" ? env.RETENTION_APPLICATION_DAYS : env.RETENTION_DRAWING_DAYS;
  const fileExpired = new Date(record.createdAt.getTime() + fileDays * 86_400_000);

  const fields: [string, string | undefined][] = [
    [copy.quote.email, record.email],
    [text.fields.mobile, record.mobile],
    [text.fields.company, record.company],
    [text.fields.job, record.jobTitle],
    [text.fields.message, record.message],
    [text.fields.coverNote, record.coverNote],
    [text.fields.consent, record.consentAt && formatDate(record.consentAt)],
    [text.fields.privacyVersion, record.privacyVersion],
    [text.fields.received, formatDate(record.createdAt)],
    [text.fields.deletedOn, formatDate(record.expiresAt)],
    [text.fields.email, text.emailStatuses[record.emailStatus]],
  ];

  const hidden = (
    <>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
    </>
  );

  return (
    <>
      <Link href={`/admin/${kind}`} prefetch={false} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
        <span aria-hidden className="rtl:rotate-180">←</span>
        {`${text.back} ${text.kinds[kind].toLowerCase()}`}
      </Link>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <h1 className={`${heading} min-w-0 break-words`}>{record.name}</h1>
        <StatusBadge status={record.status} />
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="grid min-w-0 gap-5">
          <dl className={`${card} grid gap-4 sm:grid-cols-2`}>
            {fields.map(([label, value]) =>
              value ? (
                // Long text gets the full width.
                <div key={label} className={value.length > 40 ? "min-w-0 sm:col-span-2" : "min-w-0"}>
                  <dt className="text-sm font-semibold text-muted">{label}</dt>
                  <dd className="break-words whitespace-pre-line">{value}</dd>
                </div>
              ) : null,
            )}
          </dl>

          {!!record.items?.length && (
            <section className={card}>
              <h2 className="text-xl font-bold">{copy.quote.parts}</h2>
              <ul className="mt-2 list-disc ps-5">
                {record.items.map((item) => (
                  <li key={item.sizeKey}>
                    {item.productName}, {item.partNumber}
                    {item.heightMm ? `, ${item.heightMm} mm` : ""}
                    {item.quantity ? `, ${copy.quote.quantity}: ${item.quantity}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {record.fileId && (
            <section className={card}>
              <h2 className="text-xl font-bold">{text.file}</h2>
              {file ? (
                <>
                  <p className="mt-2 break-all">{file.originalName}</p>
                  <a href={`/api/admin/files/${file._id}`} className="mt-2 inline-flex min-h-11 items-center rounded bg-navy px-5 font-bold text-white">
                    {text.download}
                  </a>
                  <p className="mt-2 text-[15px] text-muted">{text.virusWarning}</p>
                </>
              ) : (
                <p className="mt-2">{`${text.fileDeleted} ${formatDate(fileExpired)}`}</p>
              )}
            </section>
          )}
        </div>

        <div className={`${card} grid gap-4`}>
          <form action={setStatusAction} className="grid gap-3">
            {hidden}
            <label className="text-[15px] font-semibold">
              {text.status}
              <select key={record.status} name="status" defaultValue={record.status} className="mt-1.5 block min-h-11 w-full rounded border border-[#8a8ca8] bg-white px-3">
                {statuses.map((status) => (
                  <option key={status} value={status}>{text.statuses[status]}</option>
                ))}
              </select>
            </label>
            <button className={secondaryButton}>{text.save}</button>
          </form>

          <div className="border-t border-line pt-2">
            <Confirm label={text.delete} question={text.deleteQuestion}>
              <form action={deleteAction}>
                {hidden}
                <button className={dangerButton}>{confirmLabel}</button>
              </form>
            </Confirm>
          </div>
        </div>
      </div>
    </>
  );
}
