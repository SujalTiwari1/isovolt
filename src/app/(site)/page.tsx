import Link from "next/link";
import { SiteImage } from "@/components/SiteImage";
import { HomeCatalogue } from "@/features/catalogue/HomeCatalogue";
import { SizeTable } from "@/features/catalogue/SizeTable";
import { QuoteSection } from "@/features/quotes/QuoteSection";
import { JsonLd } from "@/features/seo/JsonLd";
import { pageMetadata } from "@/features/seo/metadata";
import { organizationData } from "@/features/seo/structured-data";
import { copy, quoteHref } from "@/lib/copy";
import { siteUrl } from "@/lib/env";
import { getCatalogue, getContactDetails, getHomeContent, getProduct } from "@/sanity/queries";

export async function generateMetadata() {
  const seo = (await getContactDetails())?.seo;
  return pageMetadata({
    path: "/",
    title: seo?.title || copy.seo.homeTitle,
    description: seo?.description || copy.home.intro,
  });
}

/** The product shown as the sample table, as in the approved design. */
const SAMPLE_PRODUCT = "hexagonal-insulators";

// Widths and overlap from the approved design.
const heroSizes = ["w-[44%]", "-ms-[4%] w-[25%]", "-ms-[3%] w-[33%]"];

const sectionHeading = "text-[clamp(28px,3vw,40px)] leading-tight font-extrabold";

export default async function HomePage() {
  const [{ products, categories }, home, sample, contact] = await Promise.all([
    getCatalogue(),
    getHomeContent(),
    getProduct(SAMPLE_PRODUCT),
    getContactDetails(),
  ]);

  return (
    <>
      <JsonLd
        data={organizationData(siteUrl(), { ...contact, companyName: contact?.companyName || copy.contact.companyName })}
      />
      <HomeCatalogue
        products={products}
        categories={categories}
        headline={home.headline || copy.home.title}
        intro={home.intro || copy.home.intro}
        pictures={
          <div className="flex min-w-0 flex-[1_1_520px] items-end justify-center gap-1 pb-7">
            {home.heroImages.slice(0, 3).map((picture, index) => (
              <SiteImage
                key={picture.url}
                src={picture.url}
                alt={picture.alt}
                width={480}
                height={480}
                sizes="(min-width: 768px) 300px, 45vw"
                priority
                className={`h-auto min-w-0 ${heroSizes[index]}`}
              />
            ))}
          </div>
        }
      />

      {sample && sample.columns.length > 0 && (
        <section aria-labelledby="sample" className="bg-mist">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-10 gap-y-8 px-6 py-[72px]">
            <div className="min-w-0 flex-[1_1_260px]">
              <h2 id="sample" className={sectionHeading}>{copy.home.tableTitle}</h2>
              <p className="mt-4">{copy.home.tableIntro}</p>
              <p className="mt-4">
                {copy.home.tableShown}{" "}
                <Link href={`/products/${sample.slug}`} className="underline">{sample.name}</Link>
              </p>
            </div>
            <div className="min-w-0 flex-[1_1_680px]">
              <SizeTable productSlug={sample.slug} columns={sample.columns} sizes={sample.sizes} actions={false} />
            </div>
          </div>
        </section>
      )}

      <section id="support" aria-labelledby="support-title" className="bg-navy text-white">
        <div className="flex flex-wrap items-stretch ps-[max(24px,calc(50%-596px))]">
          <div className="min-w-0 flex-[1_1_420px] py-[72px] pe-12 max-md:pe-6">
            <h2 id="support-title" className={sectionHeading}>{home.supportHeading || copy.home.supportTitle}</h2>
            <p className="mt-4 max-w-[30em] text-[19px]">{home.supportText || copy.home.supportText}</p>
            <Link href={quoteHref} className="mt-6 inline-flex min-h-12 items-center rounded bg-yellow px-6 font-bold text-navy">
              {copy.home.askEngineer}
            </Link>
          </div>
          {home.supportImage && (
            <div className="relative min-h-80 min-w-0 flex-[1_1_420px]">
              <SiteImage
                src={home.supportImage.url}
                alt={home.supportImage.alt}
                fill
                sizes="(min-width: 900px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </section>

      <QuoteSection />
    </>
  );
}
