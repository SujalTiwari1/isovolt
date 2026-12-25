// Data for search engines (SEO-3). Nothing is invented: empty values are left out.
import type { PortableTextBlock } from "next-sanity";

const absolute = (base: string, path: string) => new URL(path, base).href;

/** Drops undefined, null, empty text and empty lists. */
const compact = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, item]) => item !== undefined && item !== null && item !== "" && !(Array.isArray(item) && !item.length)),
  );

export function toPlainText(blocks: PortableTextBlock[] | null | undefined) {
  return (blocks ?? [])
    .map((block) => ((block as { children?: { text?: string }[] }).children ?? []).map((child) => child.text ?? "").join(""))
    .join("\n\n");
}

type Contact = { companyName?: string; phone?: string; email?: string; socialLinks?: { url: string }[] | null };

export function organizationData(base: string, contact: Contact) {
  return compact({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: contact.companyName,
    url: absolute(base, "/"),
    telephone: contact.phone,
    email: contact.email,
    sameAs: contact.socialLinks?.map((link) => link.url),
  });
}

type ProductInput = { slug: string; name: string; shortSpec?: string | null; images: { url: string }[] };

export function productData(base: string, product: ProductInput) {
  return compact({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortSpec,
    image: product.images.map((image) => image.url),
    url: absolute(base, `/products/${product.slug}`),
  });
}

type JobInput = {
  title: string;
  location: string;
  employmentType: string;
  postedAt?: string | null;
  closingDate?: string | null;
  description?: PortableTextBlock[] | null;
};

const employment: Record<string, string> = {
  "Full time": "FULL_TIME",
  "Part time": "PART_TIME",
  Contract: "CONTRACTOR",
  Internship: "INTERN",
};

export function jobPostingData(company: string, job: JobInput) {
  return compact({
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: toPlainText(job.description),
    datePosted: job.postedAt,
    // The last day to apply, to its end in Saudi time.
    validThrough: job.closingDate && `${job.closingDate}T23:59:59+03:00`,
    employmentType: employment[job.employmentType],
    hiringOrganization: { "@type": "Organization", name: company },
    jobLocation: { "@type": "Place", address: job.location },
  });
}
