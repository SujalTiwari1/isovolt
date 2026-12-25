// Milestone 5. Needs the Docker test database.
import { MongoClient, ObjectId, Binary } from "mongodb";
import { expect, test, type Page } from "@playwright/test";

const OWNER = { email: "owner@example.com", password: "e2e-owner-password" };
const recordId = new ObjectId();
const fileId = new ObjectId();
const client = new MongoClient("mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true");

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const db = client.db(process.env.E2E_DB);
  const day = 86_400_000;
  await db.collection("files").insertOne({
    _id: fileId, originalName: "panel drawing.pdf", contentType: "application/pdf",
    data: new Binary(Buffer.from("%PDF-1.7 test")), expiresAt: new Date(Date.now() + day),
  });
  await db.collection("quoteRequests").insertOne({
    _id: recordId, name: "Admin Test Buyer", email: "buyer@example.com", message: "Please quote.",
    items: [], fileId, status: "new", emailStatus: "failed", submissionId: String(recordId),
    createdAt: new Date(), expiresAt: new Date(Date.now() + day),
  });
});
test.afterAll(() => client.close());

async function signIn(page: Page, { email, password } = OWNER) {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("without signing in, pages redirect and downloads return 401 (ADMIN-6)", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/quote-requests", `/admin/quote-requests/${recordId}`, "/admin/account"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/sign-in$/);
    await expect(page.getByText("Admin Test Buyer")).toHaveCount(0);
  }
  expect((await request.get(`/api/admin/files/${fileId}`)).status()).toBe(401);
});

test("a wrong password is refused", async ({ page }) => {
  await signIn(page, { ...OWNER, password: "not-the-password" });
  await expect(page.getByRole("alert").filter({ hasText: "not correct" })).toBeVisible();
});

test("the owner reads a request, downloads the file, sets the status and deletes it", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => m.text().includes("Content Security Policy") && violations.push(m.text()));
  await signIn(page);
  await expect(page).toHaveURL(/\/admin\/quote-requests/);
  await expect(page.getByRole("link", { name: /Admin Test Buyer/ })).toContainText("Alert email failed");

  const response = await page.goto(`/admin/quote-requests/${recordId}`);
  expect(response!.headers()["cache-control"]).toContain("no-store");
  expect(response!.headers()["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+';/);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("panel drawing.pdf");

  const file = await page.request.get(`/api/admin/files/${fileId}`);
  expect(file.headers()["content-disposition"]).toContain("attachment");
  expect(file.headers()["cache-control"]).toBe("private, no-store");
  expect(file.headers()["x-content-type-options"]).toBe("nosniff");

  await page.getByLabel("Status").selectOption("closed");
  // Wait for the save to finish before leaving the page.
  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: "Save status" }).click();
  await (await saved).finished();
  await page.goto("/admin/quote-requests?status=closed");
  await page.getByRole("link", { name: /Admin Test Buyer/ }).click();

  await page.getByText("Delete", { exact: true }).click();
  await page.getByRole("button", { name: "Yes, do this" }).click();
  await expect(page).toHaveURL(/\/admin\/quote-requests/);
  await expect(page.getByText("Admin Test Buyer")).toHaveCount(0);
  expect((await page.request.get(`/api/admin/files/${fileId}`)).status()).toBe(404);
  expect(violations).toEqual([]);
});

test("the owner invites a colleague, who sets a password and signs in", async ({ page, browser }) => {
  await signIn(page);
  await expect(page).toHaveURL(/quote-requests/);
  await page.goto("/admin/account");
  await page.getByLabel("Colleague's email").fill("colleague@example.com");
  await page.getByRole("button", { name: "Create invitation link" }).click();
  const link = await page.getByLabel(/Copy this link/).inputValue();

  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await other.getByLabel(/New password/).fill("colleague-password-1");
  await other.getByRole("button", { name: "Save password" }).click();
  await expect(other.getByRole("status")).toContainText("saved");

  await signIn(other, { email: "colleague@example.com", password: "colleague-password-1" });
  await expect(other).toHaveURL(/\/admin\/quote-requests/);
  await other.goto("/admin/account");
  await expect(other.getByRole("heading", { name: "Admins" })).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/sign-in/);
});
