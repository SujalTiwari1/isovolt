// Milestone 7. Reads the seeded development dataset.
import { expect, test } from "@playwright/test";

const pages = ["/", "/products", "/products/drum-insulators", "/contact", "/about", "/careers", "/privacy"];

test("each page has its own title, description, canonical address and share image (SEO-1, SEO-2)", async ({ page }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const meta = (selector: string) => page.locator(selector).getAttribute("content");

  for (const path of pages) {
    await page.goto(path);
    titles.add(await page.title());
    descriptions.add((await meta('meta[name="description"]'))!);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(canonical!).pathname, path).toBe(path);
    const image = await meta('meta[property="og:image"]');
    expect(image, path).toBeTruthy();
  }
  expect(titles.size).toBe(pages.length);
  expect(descriptions.size).toBe(pages.length);
});

test("the share image exists", async ({ request }) => {
  const response = await request.get("/opengraph-image");
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("the sitemap lists public pages only, and robots points to it (SEO-2, SEO-4)", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/products/conical-insulators", "/about", "/careers", "/contact", "/privacy"]) {
    expect(sitemap).toContain(`${path}</loc>`);
  }
  expect(sitemap).not.toMatch(/\/(admin|studio|api)/);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Disallow: /studio");
  expect(robots).toMatch(/Sitemap: .+\/sitemap\.xml/);
});

test("home and product pages carry structured data (SEO-3)", async ({ page }) => {
  const types = async (path: string) => {
    await page.goto(path);
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    return scripts.map((text) => JSON.parse(text)["@type"]);
  };
  expect(await types("/")).toEqual(["Organization"]);
  expect(await types("/products/drum-insulators")).toEqual(["Product"]);
});

test("about and privacy have content, and privacy states how long data is kept", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("main")).toContainText("180 days");
  await expect(page.getByRole("main")).toContainText("365 days");
  await expect(page.getByRole("main")).toContainText("90 days");
});
