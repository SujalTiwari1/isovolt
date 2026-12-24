// PRD 4.7 data test: the development dataset equals data/products.json.
// Needs network access, so it runs only through `npm run test:data`.
import { readFileSync } from "node:fs";
import { createClient } from "next-sanity";
import { describe, expect, it } from "vitest";
import { assertDevelopmentDataset, type CatalogueData } from "../../scripts/seed-documents";
import { seedEnv } from "../../src/lib/env";

type Stored = Omit<CatalogueData["products"][number], "image" | "sizes"> & {
  imageCount: number;
  sizes: {
    key: string;
    partNumber: string;
    values: { columnKey: string; value: string }[] | null;
    heightMm: number | null;
    thread: string | null;
    voltageAc: number | null;
  }[];
};

describe.runIf(process.env.npm_lifecycle_event === "test:data")("seeded development dataset", () => {
  const data: CatalogueData = JSON.parse(readFileSync("data/products.json", "utf8"));

  it("holds 14 products and 67 sizes that equal the data file", async () => {
    const env = seedEnv();
    assertDevelopmentDataset(env.NEXT_PUBLIC_SANITY_DATASET);
    const client = createClient({
      projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
      dataset: env.NEXT_PUBLIC_SANITY_DATASET,
      apiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION,
      token: env.SANITY_WRITE_TOKEN,
      useCdn: false,
      perspective: "published",
    });

    const stored = await client.fetch<Stored[]>(`*[_type == "product" && language == "en"] | order(order asc) {
      "slug": slug.current, name, "category": category->slug.current, shortSpec, order, notes,
      "imageCount": count(images[defined(asset->url) && defined(alt)]),
      "columns": columns[]{ key, label, unit },
      "sizes": sizes[]{ key, partNumber, values[]{ columnKey, value }, heightMm, thread, voltageAc }
    }`);

    const actual = stored.map((product) => ({
      ...product,
      notes: product.notes ?? [],
      columns: (product.columns ?? []).map(({ unit, ...column }) => ({ ...column, ...(unit && { unit }) })),
      sizes: product.sizes.map((size) => ({
        key: size.key,
        partNumber: size.partNumber,
        values: Object.fromEntries((size.values ?? []).map((v) => [v.columnKey, v.value])),
        search: Object.fromEntries(
          Object.entries({ heightMm: size.heightMm, thread: size.thread, voltageAc: size.voltageAc }).filter(
            ([, value]) => value !== null,
          ),
        ),
      })),
    }));

    const expected = [...data.products]
      .sort((a, b) => a.order - b.order)
      .map(({ slug, name, category, shortSpec, order, notes, columns, sizes }) => ({
        slug, name, category, shortSpec, order, notes, columns,
        imageCount: 1,
        sizes: sizes.map((size) => ({ ...size, search: size.search ?? {} })),
      }));

    expect(actual).toHaveLength(14);
    expect(actual.flatMap((product) => product.sizes)).toHaveLength(67);
    expect(actual).toEqual(expected);
  }, 30_000);
});
