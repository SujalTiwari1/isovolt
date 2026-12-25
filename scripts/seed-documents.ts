// Turns data/products.json into Sanity documents. No I/O, so it can be tested.

export type CatalogueData = {
  categories: { slug: string; name: string; order: number }[];
  products: {
    slug: string;
    name: string;
    category: string;
    shortSpec: string;
    image: string;
    columns: { key: string; label: string; unit?: string }[];
    sizes: {
      key: string;
      partNumber: string;
      values: Record<string, string>;
      search?: { heightMm?: number; thread?: string; voltageAc?: number };
    }[];
    notes: string[];
    order: number;
    needsClientReview?: string[];
  }[];
};

export type SeedDocument = { _id: string; _type: "category" | "product" } & Record<string, unknown>;

export function assertDevelopmentDataset(dataset: string) {
  if (dataset !== "development") {
    throw new Error(`Refusing to seed "${dataset}". This script writes only to the development dataset.`);
  }
}

const slug = (current: string) => ({ _type: "slug", current });

/** `assets` maps each image path in the data file to an uploaded Sanity asset ID. */
export function buildDocuments(data: CatalogueData, assets: Record<string, string>): SeedDocument[] {
  const categories: SeedDocument[] = data.categories.map((category) => ({
    _id: `category-${category.slug}`,
    _type: "category",
    name: category.name,
    slug: slug(category.slug),
    order: category.order,
    language: "en",
  }));

  // Fields are listed one by one so that nothing else, such as needsClientReview, is uploaded.
  const products: SeedDocument[] = data.products.map((product) => ({
    _id: `product-${product.slug}`,
    _type: "product",
    name: product.name,
    slug: slug(product.slug),
    category: { _type: "reference", _ref: `category-${product.category}` },
    shortSpec: product.shortSpec,
    images: [
      {
        _key: "main",
        _type: "imageWithAlt",
        asset: { _type: "reference", _ref: assets[product.image] },
        alt: product.name,
      },
    ],
    columns: product.columns.map((column) => ({
      _key: column.key,
      _type: "column",
      key: column.key,
      label: column.label,
      ...(column.unit && { unit: column.unit }),
    })),
    sizes: product.sizes.map((size) => ({
      _key: size.key,
      _type: "size",
      key: size.key,
      partNumber: size.partNumber,
      values: Object.entries(size.values).map(([columnKey, value]) => ({
        _key: columnKey,
        _type: "sizeValue",
        columnKey,
        value,
      })),
      ...size.search,
    })),
    notes: product.notes,
    order: product.order,
    language: "en",
  }));

  return [...categories, ...products];
}

/** The home page pictures and text of the approved design. */
export function buildSiteSettings(assets: { hero: string[]; support: string }) {
  const heroAlts = ["Epoxy insulators", "Hexagonal insulator", "Conical insulators"];
  const picture = (ref: string, alt: string) => ({
    _type: "imageWithAlt",
    asset: { _type: "reference", _ref: ref },
    alt,
  });

  return {
    _id: "siteSettings",
    _type: "siteSettings",
    language: "en",
    home: {
      heroImages: assets.hero.map((ref, index) => ({ _key: `hero-${index + 1}`, ...picture(ref, heroAlts[index]) })),
      supportImage: picture(assets.support, "Technician wiring an electrical panel"),
    },
  };
}
