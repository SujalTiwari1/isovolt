// Usability of the public pages. Reads the seeded development dataset.
import { expect, test } from "@playwright/test";

test("every link in the menu and footer opens a page", async ({ page }) => {
  for (const path of ["/products", "/contact", "/careers", "/about", "/privacy"]) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the menu marks the current section", async ({ page }) => {
  await page.goto("/products/conical-insulators");
  const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Products" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Contact" })).not.toHaveAttribute("aria-current");
});

test("a product page links back to all products", async ({ page }) => {
  await page.goto("/products/conical-insulators");
  await page.getByRole("main").getByRole("link", { name: "All products" }).click();
  await expect(page).toHaveURL(/\/products$/);
});

test("the sample table on the home page shows every column on a desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 800 });
  await page.goto("/");
  const box = page.getByRole("region", { name: "Sizes" });
  expect(await box.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});

test("on a phone the part number stays in view while a table scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/products/conical-insulators");
  await expect(page.getByText("Swipe the table sideways")).toBeVisible();
  // The page section has the same name, so pick the scrolling box itself.
  const box = page.locator('div[role="region"][aria-label="Sizes"]');
  const first = page.getByRole("rowheader").first();
  const before = (await first.boundingBox())!.x;
  await box.evaluate((e) => e.scrollTo({ left: e.scrollWidth }));
  expect((await first.boundingBox())!.x).toBeCloseTo(before, 0);
});

test("loading JavaScript keeps the server's product cards instead of redrawing them", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/products", { waitUntil: "commit" });
  const picture = await page.locator("main li img").first().elementHandle();

  release();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Insulators", exact: true }).click();
  await expect(page).toHaveURL(/category=insulators/);
  expect(await picture!.evaluate((image) => image.isConnected)).toBe(true);
});
