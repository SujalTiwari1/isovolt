import type { Metadata } from "next";
import { PortableText } from "next-sanity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteImage } from "@/components/SiteImage";
import { SizeTable } from "@/features/catalogue/SizeTable";
import { QuoteSection } from "@/features/quotes/QuoteSection";
import { JsonLd } from "@/features/seo/JsonLd";
import { pageMetadata } from "@/features/seo/metadata";
import { productData } from "@/features/seo/structured-data";
import { copy } from "@/lib/copy";
import { siteUrl } from "@/lib/env";
import { getProduct, getProductSlugs } from "@/sanity/queries";

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return pageMetadata({
    path: `/products/${product.slug}`,
    title: product.seo?.title || product.name,
    description: product.seo?.description || [product.name, product.shortSpec].filter(Boolean).join(": "),
    image: product.images[0]?.url,
  });
}

const subheading = "text-2xl font-extrabold";

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const choices = product.sizes.map((size) => ({
    sizeKey: size.key,
    label: `${product.name}, ${size.partNumber}${size.heightMm ? `, ${size.heightMm} mm` : ""}`,
  }));

  return (
    <>
    <JsonLd data={productData(siteUrl(), product)} />
    <div className="mx-auto max-w-[1240px] px-6 pt-6 pb-20">
      <Link href="/products" className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
        <span aria-hidden className="rtl:rotate-180">←</span>
        {copy.product.all}
      </Link>
      <div className="flex flex-wrap gap-10">
        {/* Photos are small, so they are never shown wider than 480 px. */}
        <div className="flex w-full max-w-[480px] min-w-0 flex-col gap-4">
          {product.images.map((picture, index) => (
            <div key={picture.url} className="flex justify-center rounded-md bg-mist p-6">
              <SiteImage
                src={picture.url}
                alt={picture.alt}
                width={480}
                height={480}
                priority={index === 0}
                className="h-auto max-h-[420px] w-auto max-w-full object-contain"
              />
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-[1_1_320px]">
          <h1 className="text-[clamp(28px,3vw,40px)] leading-tight font-extrabold break-words">{product.name}</h1>
          {product.shortSpec && <p className="mt-3 text-[19px] text-muted">{product.shortSpec}</p>}
          {product.description && (
            <div className="mt-4 space-y-3">
              <PortableText value={product.description} />
            </div>
          )}
          {product.notes.length > 0 && (
            <ul className="mt-5 list-disc ps-5">
              {product.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {product.drawing && (
        <section aria-labelledby="drawing" className="mt-12">
          <h2 id="drawing" className={subheading}>{copy.product.drawing}</h2>
          <SiteImage
            src={product.drawing.url}
            alt={product.drawing.alt}
            width={720}
            height={540}
            className="mt-4 h-auto w-full max-w-[720px] object-contain"
          />
        </section>
      )}

      {product.sizes.length > 0 && (
        <section aria-labelledby="sizes" className="mt-12">
          <h2 id="sizes" className={`${subheading} mb-4`}>{copy.product.sizes}</h2>
          <SizeTable productSlug={product.slug} columns={product.columns} sizes={product.sizes} />
        </section>
      )}
    </div>
    <QuoteSection choices={choices} />
    </>
  );
}
