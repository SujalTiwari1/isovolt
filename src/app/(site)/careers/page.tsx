import Link from "next/link";
import { formatDay, isJobOpen } from "@/features/careers/jobs";
import { editableMetadata } from "@/features/seo/metadata";
import { copy } from "@/lib/copy";
import { getJobs } from "@/sanity/queries";

export const generateMetadata = () =>
  editableMetadata("careers", { path: "/careers", title: copy.nav.careers, description: copy.careers.pageDescription });

export default async function CareersPage() {
  const jobs = (await getJobs()).filter((job) => isJobOpen(job));

  return (
    <div className="mx-auto max-w-[1240px] px-6 pt-12 pb-24">
      <h1 className="mb-7 text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{copy.nav.careers}</h1>
      {jobs.length === 0 ? (
        <p className="rounded-md bg-mist p-6">{copy.careers.none}</p>
      ) : (
        <ul className="grid max-w-3xl gap-4">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/careers/${job.slug}`} className="block rounded-md border border-line p-5 hover:bg-mist">
                <h2 className="text-xl font-extrabold break-words">{job.title}</h2>
                <p className="mt-1 text-muted">{`${job.location} · ${job.employmentType}`}</p>
                {job.closingDate && <p className="mt-1 text-[15px]">{`${copy.careers.closes} ${formatDay(job.closingDate)}`}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
