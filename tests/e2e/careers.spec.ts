// Milestone 6. Creates two temporary jobs in the development dataset and removes
// them again. Skipped without a write token, as in CI.
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { expect, test } from "@playwright/test";
import { createClient } from "next-sanity";

const env = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
const token = env.SANITY_WRITE_TOKEN;
const writable = !!token && env.NEXT_PUBLIC_SANITY_DATASET === "development";

test.skip(!writable, "needs a write token for the development dataset");
test.describe.configure({ mode: "serial" });

const run = Date.now();
const jobs = [
  { id: `e2e-job-open-${run}`, title: "Temporary test job (open)", isOpen: true },
  { id: `e2e-job-closed-${run}`, title: "Temporary test job (closed)", isOpen: false },
];
const [open, closed] = jobs;

const sanity = () =>
  createClient({
    projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset: "development",
    apiVersion: env.NEXT_PUBLIC_SANITY_API_VERSION,
    token,
    useCdn: false,
  });

test.beforeAll(async () => {
  for (const job of jobs) {
    await sanity().createOrReplace({
      _id: job.id,
      _type: "job",
      title: job.title,
      slug: { _type: "slug", current: job.id },
      location: "Test only",
      employmentType: "Full time",
      postedAt: "2026-01-01",
      isOpen: job.isOpen,
      language: "en",
    });
  }
});

test.afterAll(async () => {
  if (!writable) return;
  for (const job of jobs) await sanity().delete(job.id);
});

test("an applicant applies with a CV (JOB-4, JOB-5)", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/careers/${open.id}`);
  const send = page.getByRole("button", { name: "Send application" });

  await send.click();
  await expect(page.getByText("Attach your CV.")).toBeVisible();
  await expect(page.getByLabel(/I agree/)).not.toBeChecked();

  await page.getByLabel("Name", { exact: true }).fill("Browser Applicant");
  await page.getByLabel("Email", { exact: true }).fill("applicant@example.com");
  await page.getByLabel("Mobile number").fill("0500000000");
  await page.getByLabel("Your CV").setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7 test"),
  });
  await page.getByLabel(/I agree/).check();
  await send.click();
  await expect(page.getByRole("status")).toContainText("Application received");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
});

test("a closed job says so, has no form and is not indexed (JOB-6)", async ({ page }) => {
  await page.goto(`/careers/${closed.id}`);
  await expect(page.getByText("This job is closed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send application" })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("an unknown job is not found", async ({ page }) => {
  expect((await page.goto("/careers/nothing"))?.status()).toBe(404);
});
