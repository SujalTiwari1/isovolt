import { describe, expect, it } from "vitest";
import { jobPostingData, organizationData, productData, toPlainText } from "./structured-data";

const block = (text: string) => ({ _type: "block", _key: text, children: [{ _type: "span", _key: "s", text }] });

describe("structured data (SEO-3)", () => {
  it("leaves out placeholders and empty values", () => {
    const data = organizationData("https://site.test", { companyName: "Test Co", phone: "", email: undefined });
    expect(data).toMatchObject({ "@type": "Organization", name: "Test Co", url: "https://site.test/" });
    expect(data).not.toHaveProperty("telephone");
    expect(data).not.toHaveProperty("email");
  });

  it("describes a product without inventing prices or ratings", () => {
    const data = productData("https://site.test", { slug: "drum", name: "Drum", shortSpec: "8 sizes", images: [] });
    expect(data).toMatchObject({ "@type": "Product", name: "Drum", url: "https://site.test/products/drum" });
    expect(JSON.stringify(data)).not.toMatch(/offers|price|rating|review/i);
  });

  it("describes an open job", () => {
    const data = jobPostingData(
      "Test Co",
      {
        title: "Engineer",
        location: "Dammam",
        employmentType: "Full time",
        postedAt: "2027-01-05",
        closingDate: "2027-02-01",
        description: [block("First."), block("Second.")],
      },
    );
    expect(data).toMatchObject({
      "@type": "JobPosting",
      datePosted: "2027-01-05",
      validThrough: "2027-02-01T23:59:59+03:00",
      employmentType: "FULL_TIME",
      description: "First.\n\nSecond.",
      hiringOrganization: { "@type": "Organization", name: "Test Co" },
    });
  });

  it("turns rich text into plain text", () => {
    expect(toPlainText(null)).toBe("");
  });
});
