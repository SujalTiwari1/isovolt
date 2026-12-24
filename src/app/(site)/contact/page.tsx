import type { Metadata } from "next";
import { QuoteSection } from "@/features/quotes/QuoteSection";
import { copy } from "@/lib/copy";
import { getSizesByKeys } from "@/sanity/queries";

export const metadata: Metadata = {
  title: copy.nav.contact,
  description: copy.contact.pageDescription,
};

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const { size } = await searchParams;
  const sizes = typeof size === "string" && size.length <= 100 ? await getSizesByKeys([size]) : [];
  const selected = sizes.map((item) => ({
    sizeKey: item.sizeKey,
    label: `${item.productName}, ${item.partNumber}${item.heightMm ? `, ${item.heightMm} mm` : ""}`,
  }));

  // The key restarts the form when another part is chosen.
  return <QuoteSection key={selected[0]?.sizeKey} heading="h1" selected={selected} />;
}
