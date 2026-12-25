import type { Metadata } from "next";
import Link from "next/link";
import { PortableText, type PortableTextBlock } from "next-sanity";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/features/careers/ApplicationForm";
import { formatDay, isJobOpen } from "@/features/careers/jobs";
import { JsonLd } from "@/features/seo/JsonLd";
import { pageMetadata } from "@/features/seo/metadata";
import { jobPostingData } from "@/features/seo/structured-data";
import { copy } from "@/lib/copy";
import { quoteEnv } from "@/lib/env";
import { getJob, getJobs } from "@/sanity/queries";

export async function generateStaticParams() {
  return (await getJobs()).map((job) => ({ slug: job.slug }));
}

export async function generateMetadata({ params }: PageProps<"/careers/[slug]">): Promise<Metadata> {
  const job = await getJob((await params).slug);
  if (!job) return {};
  return {
    ...pageMetadata({
      path: `/careers/${job.slug}`,
      title: job.seo?.title || job.title,
      description: job.seo?.description || `${job.title}, ${job.location}`,
    }),
    // A closed job keeps its page but leaves search results (JOB-6).
    robots: isJobOpen(job) ? undefined : { index: false },
  };
}

function Block({ title, value }: { title: string; value: PortableTextBlock[] | null }) {
  if (!value?.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <div className="mt-3 space-y-3">
        <PortableText value={value} />
      </div>
    </section>
  );
}

export default async function JobPage({ params }: PageProps<"/careers/[slug]">) {
  const job = await getJob((await params).slug);
  if (!job) notFound();
  const open = isJobOpen(job);

  return (
    <div className="mx-auto max-w-[760px] px-6 pt-6 pb-24">
      {open && <JsonLd data={jobPostingData(copy.contact.companyName, job)} />}
      <Link href="/careers" className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
        <span aria-hidden className="rtl:rotate-180">←</span>
        {copy.careers.all}
      </Link>
      <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold break-words">{job.title}</h1>
      <p className="mt-2 text-[19px] text-muted">{`${job.location} · ${job.employmentType}`}</p>
      {open && job.closingDate && <p className="mt-1">{`${copy.careers.closes} ${formatDay(job.closingDate)}`}</p>}
      {!open && (
        <div className="mt-6 rounded-md bg-mist p-6">
          <p className="text-xl font-extrabold">{copy.careers.closed}</p>
          <p className="mt-1">{copy.careers.closedBody}</p>
        </div>
      )}
      <Block title={copy.careers.description} value={job.description} />
      <Block title={copy.careers.requirements} value={job.requirements} />
      {open && (
        <section aria-labelledby="apply" className="mt-10 border-t border-line pt-8">
          <h2 id="apply" className="mb-4 text-2xl font-extrabold">{copy.careers.apply}</h2>
          <ApplicationForm siteKey={quoteEnv().NEXT_PUBLIC_TURNSTILE_SITE_KEY} job={job.slug} />
        </section>
      )}
    </div>
  );
}
