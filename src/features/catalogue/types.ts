export type CatalogueImage = { url: string; alt: string };

export type CategoryRef = { slug: string; name: string };

/** What a card and the search need. Sent to the browser. */
export type CatalogueProduct = {
  slug: string;
  name: string;
  shortSpec: string | null;
  category: CategoryRef;
  image: CatalogueImage | null;
  sizes: { key: string; partNumber: string }[];
};

export type Column = { key: string; label: string; unit?: string | null };

export type Size = {
  key: string;
  partNumber: string;
  heightMm?: number | null;
  values: { columnKey: string; value: string }[] | null;
};
