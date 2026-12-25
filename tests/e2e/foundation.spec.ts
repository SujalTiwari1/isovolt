import { expect, test } from "@playwright/test";

for (const width of [360, 1360]) {
  test(`header and footer at ${width} px`, async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) violations.push(message.text());
    });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");

    const header = page.getByRole("banner");
    if (width === 360) await header.getByText("Menu", { exact: true }).click();
    const nav = header.getByRole("navigation", { name: "Main" }).filter({ visible: true });
    for (const name of ["Products", "Technical support", "Careers", "Contact", "Request a quote"]) {
      const link = nav.getByRole("link", { name });
      await expect(link).toBeVisible();
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    const footer = page.getByRole("contentinfo");
    for (const name of ["Careers", "About", "Privacy"]) {
      await expect(footer.getByRole("link", { name })).toBeVisible();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    expect(violations).toEqual([]);
  });
}

test("security headers differ for public pages, admin and Studio", async ({ request }) => {
  const policy = async (path: string) => (await request.get(path)).headers()["content-security-policy"];

  expect(await policy("/")).toContain("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;");
  expect(await policy("/admin")).toMatch(/script-src 'self' 'nonce-[^']+';/);
  expect(await policy("/studio")).toContain("https://core.sanity-cdn.com");
});

test("an unknown page links to products and contact", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "See all products" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Contact us" })).toBeVisible();
});
