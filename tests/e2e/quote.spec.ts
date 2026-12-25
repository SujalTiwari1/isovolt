// Milestone 4. Needs the Docker test database.
import { expect, test } from "@playwright/test";

const drawing = (size: number) => {
  const buffer = Buffer.alloc(size);
  buffer.write("%PDF-1.7");
  return { name: "drawing.pdf", mimeType: "application/pdf", buffer };
};

test("a size button leads to a filled form, and the request is received (PROD-5, QUOTE-4)", async ({ page }) => {
  await page.goto("/products/conical-insulators");
  await page.getByRole("link", { name: "Request a quote: CO-1042" }).click();
  await expect(page).toHaveURL(/\/contact\?product=conical-insulators&size=conical-insulators-co-1042/);
  await expect(page.getByText(/^Conical insulators, CO-1042/)).toBeVisible();

  await page.getByLabel("Quantity").fill("12");
  await page.getByLabel("Name", { exact: true }).fill("Test Buyer");
  await page.getByLabel("Email", { exact: true }).fill("buyer@example.com");
  await page.getByLabel("Parts, quantities and your message").fill("Please quote.");
  await page.getByLabel("Drawing or photo (optional)").setInputFiles(drawing(2000));
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByRole("status")).toContainText("Request received", { timeout: 20_000 });
});

test("errors appear beside the fields and keep what was typed (QUOTE-3)", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name", { exact: true }).fill("Test Buyer");
  await page.getByRole("button", { name: "Send request" }).click();

  const email = page.getByLabel("Email", { exact: true });
  await expect(email).toHaveAttribute("aria-invalid", "true", { timeout: 20_000 });
  await expect(email).toHaveAccessibleDescription("Enter an email address, such as name@example.com.");
  await expect(email).toBeFocused();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Test Buyer");
});

test("a 6 MB file is refused with a clear message, before and after sending", async ({ page, request, baseURL }) => {
  await page.goto("/contact");
  await page.getByLabel("Drawing or photo (optional)").setInputFiles(drawing(6 * 1024 * 1024));
  await expect(page.getByText("This file is larger than 4 MB.")).toBeVisible();

  const response = await request.post("/api/quote-requests", {
    headers: { origin: baseURL! },
    multipart: { file: drawing(6 * 1024 * 1024) },
  });
  expect(response.status()).toBe(413);
});

test("a product page lets the buyer add its sizes (QUOTE-1)", async ({ page }) => {
  await page.goto("/products/conical-insulators");
  await page.getByLabel("Add a part (optional)").selectOption("conical-insulators-co-1042");
  await expect(page.getByRole("button", { name: /^Remove: Conical insulators, CO-1042/ })).toBeVisible();
});

test("the contact page fits a 360 px screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/contact?size=conical-insulators-co-1042");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test("the spam check appears when a visitor moves on before its script has loaded", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("https://challenges.cloudflare.com/turnstile/v0/api.js*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/products/conical-insulators", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "Request a quote: CO-1042" }).click();
  await expect(page).toHaveURL(/\/contact\?/);
  await expect(page.getByText(/^Conical insulators, CO-1042/)).toBeVisible();

  release();
  await expect(page.locator('[name="cf-turnstile-response"]')).toBeAttached({ timeout: 15_000 });
});
