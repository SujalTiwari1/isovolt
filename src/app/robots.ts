import type { MetadataRoute } from "next";
import { isPreview, siteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  // A preview deployment is kept out of search engines altogether (SEO-4).
  if (isPreview()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/studio", "/api"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).href,
  };
}
