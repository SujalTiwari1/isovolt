import { ProductsCatalogue } from "@/features/catalogue/ProductsCatalogue";
import { editableMetadata } from "@/features/seo/metadata";
import { copy } from "@/lib/copy";
import { getCatalogue } from "@/sanity/queries";

export const generateMetadata = () =>
  editableMetadata("products", { path: "/products", title: copy.nav.products, description: copy.catalogue.pageDescription });

export default async function ProductsPage() {
  const { products, categories } = await getCatalogue();

  return (
    <div className="mx-auto max-w-[1240px] px-6 pt-12 pb-20">
      <h1 className="mb-7 text-[clamp(28px,3vw,40px)] leading-tight font-extrabold">{copy.catalogue.range}</h1>
      <ProductsCatalogue products={products} categories={categories} />
    </div>
  );
}
