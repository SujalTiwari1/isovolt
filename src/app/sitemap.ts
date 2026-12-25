import type { MetadataRoute } from "next";
import { isJobOpen } from "@/features/careers/jobs";
import { siteUrl } from "@/lib/env";
import { getJobs, getProductSlugs } from "@/sanity/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, jobs] = await Promise.all([getProductSlugs(), getJobs()]);
  const paths = [
    "/",
    "/products",
    "/about",
    "/careers",
    "/contact",
    "/privacy",
    ...products.map((slug) => `/products/${slug}`),
    ...jobs.filter((job) => isJobOpen(job)).map((job) => `/careers/${job.slug}`),
  ];
  return paths.map((path) => ({ url: new URL(path, siteUrl()).href }));
}
