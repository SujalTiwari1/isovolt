import Link from "next/link";
import { notFound } from "next/navigation";
import { isKind, isStatus, listRecords, statuses } from "@/features/admin/records";
import { card, formatDate, heading, StatusBadge } from "@/features/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { copy } from "@/lib/copy";

const text = copy.admin;

export default async function ListPage({ params, searchParams }: PageProps<"/admin/[kind]">) {
  await requireAdmin();
  const { kind } = await params;
  if (!isKind(kind)) notFound();

  const query = await searchParams;
  const status = isStatus(query.status) ? query.status : undefined;
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const { records, pages } = await listRecords(kind, status, page);

  const href = (next: { status?: string; page?: number }) => {
    const search = new URLSearchParams();
    if (next.status) search.set("status", next.status);
    if (next.page && next.page > 1) search.set("page", String(next.page));
    return `/admin/${kind}?${search}`;
  };

  return (
    <>
      <h1 className={heading}>{text.kinds[kind]}</h1>
      <nav aria-label={text.status} className="mt-4 flex flex-wrap gap-2">
        {[undefined, ...statuses].map((option) => (
          <Link
            key={option ?? "all"}
            href={href({ status: option })}
            prefetch={false}
            aria-current={option === status ? "page" : undefined}
            className="flex min-h-11 items-center rounded border-[1.5px] border-navy bg-white px-4 font-semibold aria-[current=page]:bg-navy aria-[current=page]:text-white"
          >
            {option ? text.statuses[option] : copy.catalogue.all}
          </Link>
        ))}
      </nav>

      {records.length === 0 ? (
        <p className={`mt-6 ${card}`}>{text.noRecords}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {records.map((record) => (
            <li key={String(record._id)}>
              <Link
                href={`/admin/${kind}/${record._id}`}
                prefetch={false}
                className="grid items-center gap-x-6 gap-y-1 px-5 py-4 hover:bg-yellow/10 md:grid-cols-[1.2fr_1.4fr_8rem_11rem]"
              >
                <strong className="min-w-0 break-words">{record.name}</strong>
                <span className="min-w-0 break-words">{record.jobTitle ?? record.email}</span>
                <span><StatusBadge status={record.status} /></span>
                <span className="text-[15px] text-muted">{formatDate(record.createdAt)}</span>
                {record.emailStatus === "failed" && (
                  <span className="text-[15px] font-semibold text-alert md:col-span-4">{text.emailFailed}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <p className="mt-4 flex items-center gap-4">
          {page > 1 && <Link href={href({ status, page: page - 1 })} prefetch={false} className="underline">{text.previous}</Link>}
          <span>{`${page} / ${pages}`}</span>
          {page < pages && <Link href={href({ status, page: page + 1 })} prefetch={false} className="underline">{text.next}</Link>}
        </p>
      )}
    </>
  );
}
