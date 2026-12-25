import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { searchProducts } from "./search";
import type { CatalogueProduct } from "./types";

// The real catalogue, shaped as the query returns it.
const data = JSON.parse(readFileSync("data/products.json", "utf8"));
const products: CatalogueProduct[] = data.products.map(
  (p: { slug: string; name: string; shortSpec: string; category: string; sizes: { key: string; partNumber: string }[] }) => ({
    slug: p.slug,
    name: p.name,
    shortSpec: p.shortSpec,
    category: { slug: p.category, name: data.categories.find((c: { slug: string }) => c.slug === p.category).name },
    image: null,
    sizes: p.sizes.map(({ key, partNumber }) => ({ key, partNumber })),
  }),
);
const slugs = (query: string, category = "all") => searchProducts(products, query, category).map((r) => r.product.slug);

describe("searchProducts", () => {
  it("returns every product in order for an empty search", () => {
    expect(slugs("")).toEqual(products.map((p) => p.slug));
  });

  it.each(["co1042", "CO-1042", " co 1042 ", "Co/1042"])("finds the part number typed as %j", (query) => {
    const [result] = searchProducts(products, query, "all");
    expect(result.product.slug).toBe("conical-insulators");
    expect(result.match).toEqual({ key: "conical-insulators-co-1042", partNumber: "CO-1042" });
  });

  it("finds s1506 although the part number has a separator", () => {
    const [result] = searchProducts(products, "s1506", "all");
    expect(result.match?.partNumber.replace(/[\s/-]/g, "").toLowerCase()).toContain("s1506");
  });

  it("matches the name, short spec and category without naming a part", () => {
    expect(slugs("hexagonal")).toContain("hexagonal-insulators");
    expect(slugs("3.3 kV")).toEqual(["epoxy-insulators"]);
    expect(slugs("terminals and collectors")).toHaveLength(3);
    expect(searchProducts(products, "drum", "all")[0].match).toBeUndefined();
  });

  it("applies the category filter and the search together", () => {
    expect(slugs("", "insulators")).toHaveLength(7);
    expect(slugs("co1042", "supports-and-clips")).toEqual([]);
  });

  it("returns nothing when nothing matches", () => {
    expect(slugs("zzzz")).toEqual([]);
  });
});
