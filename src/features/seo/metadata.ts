// Title, description, canonical address and share image for one page (SEO-1, SEO-2).
import "server-only";
import type { Metadata } from "next";
import { copy } from "@/lib/copy";
import { getPage } from "@/sanity/queries";

type Page = { path: string; title: string; description: string; image?: string };

export function pageMetadata({ path, title, description, image = "/opengraph-image" }: Page): Metadata {
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: copy.siteName, url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image" },
  };
}

/** For a fixed page: a Sanity "page" with the same web address can override the text. */
export async function editableMetadata(slug: string, fallback: Page) {
  const seo = (await getPage(slug))?.seo;
  return pageMetadata({
    ...fallback,
    title: seo?.title || fallback.title,
    description: seo?.description || fallback.description,
  });
}
