// Milestone 3. Reads the seeded development dataset.
import { expect, test, type Page } from "@playwright/test";

const card = (page: Page, name: string) => page.getByRole("link", { name: new RegExp(`^${name}`) });
const search = (page: Page) => page.getByLabel("Search the catalogue");

test("searching a part number on the home page leads to its row (CAT-3)", async ({ page }) => {
  await page.goto("/");
  await search(page).fill("co1042");
  await expect(card(page, "Conical insulators")).toContainText("CO-1042");
  await expect(card(page, "Drum insulators")).toHaveCount(0);

  await card(page, "Conical insulators").click();
  await expect(page).toHaveURL(/\/products\/conical-insulators#conical-insulators-co-1042$/);
  await expect(page.locator("#conical-insulators-co-1042")).toBeInViewport();
});

test("search and filter are kept in the URL, and back works (CAT-5, CAT-6)", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Supports and clips" }).click();
  await expect(page).toHaveURL(/category=supports-and-clips/);
  await expect(card(page, "Conical insulators")).toHaveCount(0);

  await search(page).fill("crane");
  await expect(page).toHaveURL(/q=crane/);
  await expect(card(page, "Crane insulators")).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/products$/);
  await expect(card(page, "Conical insulators")).toBeVisible();

  await page.goto("/products?q=zzzz");
  await expect(page.getByRole("status")).toContainText("No products match");
});

test("all products are visible and linked without JavaScript (CAT-8)", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/", "/products"]) {
    await page.goto(path);
    const links = page.locator('main ul a[href^="/products/"]');
    await expect(links).toHaveCount(14);
    await expect(links.first()).toBeVisible();
  }
  await context.close();
});

test("a product page shows its own columns and a quote link per size (PROD-2, PROD-5)", async ({ page }) => {
  await page.goto("/products/conical-insulators");
  await expect(page.getByRole("columnheader", { name: "Height (H) (mm)" })).toBeVisible();
  await expect(page.getByRole("rowheader")).toHaveCount(11);
  await expect(page.getByRole("link", { name: "Request a quote: CO-1042" })).toHaveAttribute(
    "href",
    "/contact?product=conical-insulators&size=conical-insulators-co-1042",
  );
});

test("an unknown product is not found", async ({ page }) => {
  expect((await page.goto("/products/nothing"))?.status()).toBe(404);
});

for (const width of [360, 1360]) {
  test(`no sideways page scrolling and no broken pictures at ${width} px`, async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/products", "/products/finger-type-supports", "/products/earthing-strip-and-dc-clips"]) {
      await page.goto(path);
      // Bring lazy pictures into view before checking them.
      for (const image of await page.locator("main img").all()) await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => page.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).length))
        .toBe(0);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBe(0);
    }
    // Links to pages of later milestones are prefetched and answer 404.
    expect(problems.filter((text) => !text.includes("404"))).toEqual([]);
  });
}
