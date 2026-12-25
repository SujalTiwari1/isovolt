// Catalogue search (CAT-2, CAT-3, CAT-5). Runs in the browser.
import type { CatalogueProduct } from "./types";

export type SearchResult = {
  product: CatalogueProduct;
  /** Set when the search matched a part number. */
  match?: CatalogueProduct["sizes"][number];
};

/** Ignores case, spaces, hyphens and slashes. */
const normalise = (text: string) => text.toLowerCase().replace(/[\s\-/]/g, "");

export function searchProducts(products: CatalogueProduct[], query: string, category: string): SearchResult[] {
  const inCategory = category === "all" ? products : products.filter((p) => p.category.slug === category);
  const needle = normalise(query);
  if (!needle) return inCategory.map((product) => ({ product }));

  return inCategory.flatMap((product) => {
    const parts = product.sizes.filter((size) => normalise(size.partNumber).includes(needle));
    const match = parts.find((size) => normalise(size.partNumber) === needle) ?? parts[0];
    if (match) return [{ product, match }];

    const fields = [product.name, product.shortSpec ?? "", product.category.name];
    return fields.some((field) => normalise(field).includes(needle)) ? [{ product }] : [];
  });
}
