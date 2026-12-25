// All reads of published content. Each is cached until the Sanity webhook
// expires one of its tags, which are document types (CMS-2).
import "server-only";
import type { PortableTextBlock } from "next-sanity";
import type { CatalogueImage, CatalogueProduct, CategoryRef, Column, Size } from "@/features/catalogue/types";
import { copy } from "@/lib/copy";
import { isDevelopment } from "@/lib/env";
import { client } from "./lib/client";
import { urlFor } from "./lib/image";

type RawImage = { asset?: { _ref: string }; alt?: string; crop?: unknown; hotspot?: unknown } | null;

const image = `{ asset, alt, crop, hotspot }`;

function toImage(raw: RawImage | undefined, width = 960): CatalogueImage | null {
  if (!raw?.asset) return null;
  return { url: urlFor(raw).width(width).fit("max").url(), alt: raw.alt ?? "" };
}

const toImages = (list: RawImage[] | null | undefined) =>
  (list ?? []).map((raw) => toImage(raw)).filter((item) => item !== null);

function read<T>(query: string, tags: string[], params: Record<string, string | string[]> = {}, revalidate?: number) {
  // Sanity's webhook cannot reach a local machine, so a saved reply would stay
  // stale for ever. Development always reads fresh content.
  if (isDevelopment()) return client.fetch<T>(query, params, { cache: "no-store" });
  // Without `force-cache`, Next.js 16 does not cache the request at all.
  return client.fetch<T>(query, params, { cache: "force-cache", next: { tags, revalidate } });
}

const published = `language == "en" && defined(slug.current)`;

type Seo = { title?: string; description?: string };

export async function getCatalogue() {
  const data = await read<{
    categories: CategoryRef[];
    products: (Omit<CatalogueProduct, "image"> & { image: RawImage })[];
  }>(
    `{
      "categories": *[_type == "category" && ${published}] | order(order asc) { "slug": slug.current, name },
      "products": *[_type == "product" && ${published} && defined(category->slug.current)] | order(order asc) {
        "slug": slug.current, name, shortSpec,
        "category": category->{ "slug": slug.current, name },
        "image": images[0]${image},
        "sizes": coalesce(sizes[]{ key, partNumber }, [])
      }
    }`,
    ["product", "category"],
  );

  return {
    categories: data.categories,
    products: data.products.map((product) => ({ ...product, image: toImage(product.image, 480) })),
  };
}

type RawProduct = {
  slug: string;
  name: string;
  shortSpec: string | null;
  description: PortableTextBlock[] | null;
  images: RawImage[] | null;
  drawing: RawImage;
  columns: Column[] | null;
  sizes: Size[] | null;
  notes: string[] | null;
  seo: { title?: string; description?: string } | null;
};

export async function getProduct(slug: string) {
  const product = await read<RawProduct | null>(
    `*[_type == "product" && language == "en" && slug.current == $slug][0] {
      "slug": slug.current, name, shortSpec, description, notes, seo,
      "images": images[]${image}, "drawing": drawing${image},
      "columns": columns[]{ key, label, unit },
      "sizes": sizes[]{ key, partNumber, heightMm, values[]{ columnKey, value } }
    }`,
    ["product"],
    { slug },
  );
  if (!product) return null;

  return {
    ...product,
    images: toImages(product.images),
    drawing: toImage(product.drawing, 1200),
    columns: product.columns ?? [],
    sizes: product.sizes ?? [],
    notes: product.notes ?? [],
  };
}

export function getProductSlugs() {
  return read<string[]>(`*[_type == "product" && ${published}].slug.current`, ["product"]);
}

export async function getHomeContent() {
  const settings = await read<{
    home?: {
      headline?: string;
      intro?: string;
      supportHeading?: string;
      supportText?: string;
      heroImages?: RawImage[];
      supportImage?: RawImage;
    };
  } | null>(
    `*[_type == "siteSettings" && _id == "siteSettings" && language == "en"][0] {
      home{ headline, intro, supportHeading, supportText,
        "heroImages": heroImages[]${image}, "supportImage": supportImage${image} }
    }`,
    ["siteSettings"],
  );
  const home = settings?.home;

  return { ...home, heroImages: toImages(home?.heroImages), supportImage: toImage(home?.supportImage, 1400) };
}

/** Names for the parts in a quote request, in any order. Unknown keys are left out. */
export async function getSizesByKeys(keys: string[]) {
  const products = await read<{ name: string; sizes: { key: string; partNumber: string; heightMm: number | null }[] | null }[]>(
    `*[_type == "product" && ${published} && count(sizes[key in $keys]) > 0] {
      name, "sizes": sizes[key in $keys]{ key, partNumber, heightMm }
    }`,
    ["product"],
    { keys },
  );

  return products.flatMap((product) =>
    (product.sizes ?? []).map((size) => ({
      sizeKey: size.key,
      productName: product.name,
      partNumber: size.partNumber,
      ...(size.heightMm && { heightMm: size.heightMm }),
    })),
  );
}

export function getContactDetails() {
  return read<{
    companyName?: string;
    address?: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    mapLink?: string;
    socialLinks?: { label: string; url: string }[] | null;
    seo?: Seo | null;
  } | null>(
    `*[_type == "siteSettings" && _id == "siteSettings" && language == "en"][0] {
      companyName, address, phone, whatsapp, email, mapLink, socialLinks[]{ label, url }, seo
    }`,
    ["siteSettings"],
  );
}

export type Job = {
  id: string;
  slug: string;
  title: string;
  location: string;
  employmentType: string;
  postedAt: string | null;
  closingDate: string | null;
  isOpen: boolean | null;
  description: PortableTextBlock[] | null;
  requirements: PortableTextBlock[] | null;
  seo: { title?: string; description?: string } | null;
};

const jobFields = `"id": _id, "slug": slug.current, title, location, employmentType, postedAt, closingDate, isOpen`;

// Jobs refresh every hour, so that closing dates take effect (PRD 4.1).
const HOUR = 3600;

export function getJobs() {
  return read<Job[]>(`*[_type == "job" && ${published}] | order(postedAt desc) { ${jobFields} }`, ["job"], {}, HOUR);
}

export function getJob(slug: string) {
  return read<Job | null>(
    `*[_type == "job" && language == "en" && slug.current == $slug][0] { ${jobFields}, description, requirements, seo }`,
    ["job"],
    { slug },
    HOUR,
  );
}

/** Never cached: a job closed a moment ago must already be refused (JOB-6). */
export function getJobForApplication(slug: string) {
  return client.fetch<Pick<Job, "id" | "title" | "isOpen" | "closingDate"> | null>(
    `*[_type == "job" && language == "en" && slug.current == $slug][0] { "id": _id, title, isOpen, closingDate }`,
    { slug },
    { cache: "no-store" },
  );
}

export async function getPrivacyVersion() {
  const version = await client.fetch<string | null>(
    `*[_type == "siteSettings" && _id == "siteSettings" && language == "en"][0].privacyVersion`,
    {},
    { cache: "no-store" },
  );
  return version || copy.privacy.version;
}

export function getPage(slug: string) {
  return read<{
    title: string;
    sections: { heading?: string; body?: PortableTextBlock[] }[] | null;
    seo: Seo | null;
  } | null>(
    `*[_type == "page" && language == "en" && slug.current == $slug][0] { title, sections[]{ heading, body }, seo }`,
    ["page"],
    { slug },
  );
}
