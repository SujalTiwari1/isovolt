// The application route against a real database. Start it with `npm run db:test:up`.
// Cloudflare, Resend and Sanity are outside services, so they are replaced.
import { randomUUID } from "node:crypto";
import { MongoClient, type Db } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createIndexes } from "../../src/server/db/indexes";

const jobs: Record<string, { id: string; title: string; isOpen: boolean; closingDate?: string }> = {
  "test-open": { id: "job-1", title: "Test engineer", isOpen: true },
  "test-off": { id: "job-2", title: "Switched off", isOpen: false },
  "test-past": { id: "job-3", title: "Past", isOpen: true, closingDate: "2020-01-01" },
};
vi.mock("@/sanity/queries", () => ({
  getJobForApplication: vi.fn(async (slug: string) => jobs[slug] ?? null),
  getPrivacyVersion: vi.fn(async () => "2027-01-01"),
}));

const uri = "mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true";
const dbName = `test_${randomUUID().slice(0, 8)}`;
for (const [name, value] of Object.entries({
  MONGODB_URI: uri,
  MONGODB_DB: dbName,
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "site@example.com",
  QUOTE_ALERT_TO: "sales@example.com",
  CAREERS_ALERT_TO: "jobs@example.com",
  TURNSTILE_SECRET_KEY: "secret",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site",
  RATE_LIMIT_SECRET: "rate-secret",
  NEXT_PUBLIC_SITE_URL: "http://site.test",
})) {
  vi.stubEnv(name, value);
}

let emailStatus = 200;
const emails: { to: unknown; text: string; attachments?: unknown }[] = [];
vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("challenges.cloudflare.com")) return Response.json({ success: true });
  if (url.includes("api.resend.com")) {
    emails.push(JSON.parse(String(init?.body)));
    return emailStatus === 200
      ? Response.json({ id: "email-1" })
      : Response.json({ name: "application_error", message: "down" }, { status: emailStatus });
  }
  throw new Error("unexpected request");
});

const { POST } = await import("../../src/app/api/applications/route");

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
let db: Db;

const cv = (size = 100, head = "%PDF-1.7") => {
  const data = new Uint8Array(size);
  data.set(new TextEncoder().encode(head));
  return new File([data], "cv.pdf", { type: "application/pdf" });
};

let address = 0;
function send(fields: Record<string, string | File | null> = {}) {
  const form = new FormData();
  const values = {
    job: "test-open",
    name: "Test Applicant",
    email: "applicant@example.com",
    mobile: "0500000000",
    consent: "on",
    file: cv(),
    submissionId: randomUUID(),
    "cf-turnstile-response": "token",
    ...fields,
  };
  for (const [key, value] of Object.entries(values)) if (value !== null) form.set(key, value);
  return POST(
    new Request("http://site.test/api/applications", {
      method: "POST",
      body: form,
      headers: { origin: "http://site.test", host: "site.test", "x-forwarded-for": `10.1.0.${address}` },
    }),
  );
}

const applications = () => db.collection("applications");
const days = (date: Date) => Math.round((date.getTime() - Date.now()) / 86_400_000);

beforeAll(async () => {
  await client.connect();
  db = client.db(dbName);
  await createIndexes(db);
});

afterAll(async () => {
  await db.dropDatabase();
  await client.close();
});

beforeEach(async () => {
  address += 1;
  emailStatus = 200;
  emails.length = 0;
  await Promise.all(["applications", "files"].map((name) => db.collection(name).deleteMany({})));
});

describe("POST /api/applications", () => {
  it("stores the application and CV with consent, then emails the client", async () => {
    const response = await send();
    expect(response.status).toBe(201);

    const record = (await applications().findOne())!;
    const file = (await db.collection("files").findOne())!;
    expect(record).toMatchObject({
      jobId: "job-1",
      jobTitle: "Test engineer",
      privacyVersion: "2027-01-01",
      status: "new",
      emailStatus: "sent",
    });
    expect(record.consentAt).toBeInstanceOf(Date);
    expect(file).toMatchObject({ ownerCollection: "applications", contentType: "application/pdf" });
    expect(record.fileId).toEqual(file._id);
    expect(days(record.expiresAt)).toBe(180);
    expect(days(file.expiresAt)).toBe(180);

    expect(emails[0].to).toEqual(["jobs@example.com"]);
    expect(emails[0].text).toContain(`http://site.test/admin/applications/${record._id}`);
    expect(emails[0].attachments).toBeUndefined();
  });

  it("refuses a switched-off, expired or unknown job with 409 (JOB-6)", async () => {
    for (const job of ["test-off", "test-past", "no-such-job"]) {
      address += 1;
      expect((await send({ job })).status, job).toBe(409);
    }
    expect(await applications().countDocuments()).toBe(0);
  });

  it("requires a CV, consent and the other fields", async () => {
    const response = await send({ file: null, consent: null, name: "", mobile: "" });
    expect(response.status).toBe(400);
    expect(Object.keys((await response.json()).fieldErrors).sort()).toEqual(["consent", "file", "mobile", "name"]);
  });

  it("refuses a CV that is too large or of the wrong type", async () => {
    expect((await send({ file: cv(4 * 1024 * 1024 + 1) })).status).toBe(413);
    expect((await send({ file: cv(100, "<script>") })).status).toBe(415);
    expect(await applications().countDocuments()).toBe(0);
  });

  it("creates one record for a repeated form and keeps it when the email fails", async () => {
    emailStatus = 500;
    const submissionId = randomUUID();
    expect((await send({ submissionId })).status).toBe(201);
    expect((await send({ submissionId })).status).toBe(201);
    expect(await applications().countDocuments()).toBe(1);
    expect((await applications().findOne())!.emailStatus).toBe("failed");
  });
});
