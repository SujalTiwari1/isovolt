import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assertDevelopmentDataset, buildDocuments, buildSiteSettings, type CatalogueData } from "./seed-documents";

const data: CatalogueData = JSON.parse(readFileSync("data/products.json", "utf8"));
const assets = Object.fromEntries(data.products.map((p) => [p.image, `image-${p.slug}`]));
const documents = buildDocuments(data, assets);
const products = documents.filter((d) => d._type === "product");

describe("buildDocuments", () => {
  it("builds 3 categories and 14 products with 67 sizes", () => {
    expect(documents.filter((d) => d._type === "category")).toHaveLength(3);
    expect(products).toHaveLength(14);
    expect(products.flatMap((p) => p.sizes as unknown[])).toHaveLength(67);
  });

  it("uses stable, public IDs so that a second run updates the same documents", () => {
    expect(buildDocuments(data, assets)).toEqual(documents);
    expect(documents.every((d) => /^(category|product)-[a-z0-9-]+$/.test(d._id))).toBe(true);
    expect(new Set(documents.map((d) => d._id)).size).toBe(17);
  });

  it("marks every document as English", () => {
    expect(documents.every((d) => d.language === "en")).toBe(true);
  });

  it("never uploads the client review notes", () => {
    expect(JSON.stringify(documents)).not.toContain("needsClientReview");
    for (const note of data.products.flatMap((p) => p.needsClientReview ?? [])) {
      expect(JSON.stringify(documents)).not.toContain(note.slice(0, 40));
    }
  });

  it("keeps size values exactly and gives every photo alt text", () => {
    const conical = products.find((p) => p._id === "product-conical-insulators")!;
    expect(conical.sizes).toContainEqual(
      expect.objectContaining({
        key: "conical-insulators-co-1011",
        partNumber: "CO-1011",
        heightMm: 25,
        thread: "M6",
        voltageAc: 400,
        values: expect.arrayContaining([expect.objectContaining({ columnKey: "voltage", value: "400/500" })]),
      }),
    );
    expect(conical.images).toEqual([expect.objectContaining({ alt: "Conical insulators" })]);
  });
});

describe("assertDevelopmentDataset", () => {
  it("refuses any dataset except development", () => {
    expect(() => assertDevelopmentDataset("development")).not.toThrow();
    expect(() => assertDevelopmentDataset("production")).toThrow(/development/);
    expect(() => assertDevelopmentDataset("staging")).toThrow(/development/);
  });
});

describe("buildSiteSettings", () => {
  const settings = buildSiteSettings({ hero: ["image-a", "image-b", "image-c"], support: "image-d" });

  it("is the one English settings document", () => {
    expect(settings).toMatchObject({ _id: "siteSettings", _type: "siteSettings", language: "en" });
  });

  it("gives every home picture alt text", () => {
    const images = [...settings.home.heroImages, settings.home.supportImage];
    expect(images).toHaveLength(4);
    expect(images.every((image) => image.alt && image.asset._ref)).toBe(true);
  });

  it("does not invent contact details", () => {
    expect(JSON.stringify(settings)).not.toMatch(/phone|whatsapp|email/i);
  });
});
