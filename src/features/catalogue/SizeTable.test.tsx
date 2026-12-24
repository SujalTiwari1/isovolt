import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SizeTable } from "./SizeTable";

const columns = [
  { key: "height", label: "Height (H)", unit: "mm" },
  { key: "way", label: "Way" },
];
const sizes = [
  { key: "p-1", partNumber: "EI-11kV", values: [{ columnKey: "height", value: "60" }] },
  { key: "p-2", partNumber: "EI-11kV", values: [{ columnKey: "way", value: "3" }] },
];
const html = renderToStaticMarkup(<SizeTable productSlug="epoxy" columns={columns} sizes={sizes} />);

describe("SizeTable", () => {
  it("takes headers from the product, with units", () => {
    expect(html).toContain(">Height (H) (mm)</th>");
    expect(html).toContain(">Way</th>");
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
  });

  it("shows a dash for a missing value", () => {
    expect(html.match(/>–</g)).toHaveLength(2);
  });

  it("identifies each size by key, even when part numbers repeat", () => {
    expect(html).toContain('id="p-1"');
    expect(html).toContain('id="p-2"');
    expect(html).toContain('href="/contact?product=epoxy&amp;size=p-2"');
  });

  it("lists part numbers when the product has no columns", () => {
    const list = renderToStaticMarkup(<SizeTable productSlug="clips" columns={[]} sizes={sizes} />);
    expect(list).not.toContain("<table");
    expect(list).toContain("<li");
    expect(list).toContain('id="p-2"');
  });
});
