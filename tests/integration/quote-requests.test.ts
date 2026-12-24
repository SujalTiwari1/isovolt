// The quote route against a real database. Start it with `npm run db:test:up`.
// Cloudflare, Resend and Sanity are outside services, so they are replaced.
import { randomUUID } from "node:crypto";
import { MongoClient, type Db } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createIndexes } from "../../src/server/db/indexes";

vi.mock("@/sanity/queries", () => ({
  getSizesByKeys: vi.fn(async (keys: string[]) =>
    keys
      .filter((key) => key === "conical-insulators-co-1042")
      .map((sizeKey) => ({ sizeKey, productName: "Conical insulators", partNumber: "CO-1042", heightMm: 50 })),
  ),
}));

const uri = "mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true";
const dbName = `test_${randomUUID().slice(0, 8)}`;
for (const [name, value] of Object.entries({
  MONGODB_URI: uri,
  MONGODB_DB: dbName,
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "site@example.com",
  QUOTE_ALERT_TO: "sales@example.com",
  TURNSTILE_SECRET_KEY: "secret",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site",
  RATE_LIMIT_SECRET: "rate-secret",
  NEXT_PUBLIC_SITE_URL: "http://site.test",
})) {
  vi.stubEnv(name, value);
}

let spamPasses = true;
let emailStatus = 200;
const emails: { to: unknown; text: string; attachments?: unknown }[] = [];
vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url.includes("challenges.cloudflare.com")) return Response.json({ success: spamPasses });
  if (url.includes("api.resend.com")) {
    emails.push(JSON.parse(String(init?.body)));
    return emailStatus === 200
      ? Response.json({ id: "email-1" })
      : Response.json({ name: "application_error", message: "down" }, { status: emailStatus });
  }
  throw new Error("unexpected request");
});

const { POST } = await import("../../src/app/api/quote-requests/route");

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
let db: Db;

const pdf = (size = 100) => {
  const data = new Uint8Array(size);
  data.set(new TextEncoder().encode("%PDF-1.7"));
  return new File([data], "drawing.pdf", { type: "application/pdf" });
};

let address = 0;
function send(fields: Record<string, string | File> = {}, headers: Record<string, string> = {}) {
  const form = new FormData();
  const values = {
    name: "Test Buyer",
    email: "buyer@example.com",
    message: "Please quote.",
    submissionId: randomUUID(),
    "cf-turnstile-response": "token",
    ...fields,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return POST(
    new Request("http://site.test/api/quote-requests", {
      method: "POST",
      body: form,
      headers: { origin: "http://site.test", host: "site.test", "x-forwarded-for": `10.0.0.${address}`, ...headers },
    }),
  );
}

const requests = () => db.collection("quoteRequests");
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
  spamPasses = true;
  emailStatus = 200;
  emails.length = 0;
  await Promise.all(["quoteRequests", "files"].map((name) => db.collection(name).deleteMany({})));
});

describe("POST /api/quote-requests", () => {
  it("stores the request and drawing, then emails the client", async () => {
    const items = JSON.stringify([{ sizeKey: "conical-insulators-co-1042", quantity: 20 }]);
    const response = await send({ items, file: pdf() });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });

    const record = (await requests().findOne())!;
    const file = (await db.collection("files").findOne())!;
    expect(record).toMatchObject({
      status: "new",
      emailStatus: "sent",
      items: [{ productName: "Conical insulators", partNumber: "CO-1042", heightMm: 50, quantity: 20 }],
    });
    expect(record.fileId).toEqual(file._id);
    expect(file).toMatchObject({ ownerCollection: "quoteRequests", contentType: "application/pdf", size: 100 });
    expect(file.ownerId).toEqual(record._id);
    // Retention: real dates, so that the TTL index deletes them.
    expect(days(record.expiresAt)).toBe(365);
    expect(days(file.expiresAt)).toBe(90);

    expect(emails).toHaveLength(1);
    expect(emails[0].text).toContain("CO-1042");
    expect(emails[0].text).toContain(`http://site.test/admin/quote-requests/${record._id}`);
    expect(emails[0].attachments).toBeUndefined();
  });

  it("creates one record when the same form arrives twice", async () => {
    const submissionId = randomUUID();
    const responses = await Promise.all([send({ submissionId }), send({ submissionId })]);
    const retry = await send({ submissionId });

    expect([...responses, retry].map((r) => r.status)).toEqual([201, 201, 201]);
    expect(await requests().countDocuments()).toBe(1);
    expect(emails).toHaveLength(1);
  });

  it("keeps the request and reports success when the email fails", async () => {
    emailStatus = 500;
    expect((await send()).status).toBe(201);
    expect((await requests().findOne())!.emailStatus).toBe("failed");
  });

  it("answers 400 with a message for each wrong field", async () => {
    const response = await send({ name: "", email: "nope", message: "" });
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(Object.keys(body.fieldErrors).sort()).toEqual(["email", "message", "name"]);
    expect(await requests().countDocuments()).toBe(0);
  });

  it("refuses a part that does not exist", async () => {
    const response = await send({ items: JSON.stringify([{ sizeKey: "made-up" }]) });
    expect(response.status).toBe(400);
    expect((await response.json()).fieldErrors).toHaveProperty("items");
  });

  it("refuses a file over 4 MB with 413", async () => {
    const response = await send({ file: pdf(4 * 1024 * 1024 + 1) });
    expect(response.status).toBe(413);
    expect(await requests().countDocuments()).toBe(0);
  });

  it("checks the file type from its content", async () => {
    const fake = new File(["<script>"], "drawing.pdf", { type: "application/pdf" });
    expect((await send({ file: fake })).status).toBe(415);
    expect(await db.collection("files").countDocuments()).toBe(0);
  });

  it("refuses a failed spam check and another website's form", async () => {
    spamPasses = false;
    expect((await send()).status).toBe(400);
    spamPasses = true;
    expect((await send({}, { origin: "http://elsewhere.test" })).status).toBe(400);
    expect(await requests().countDocuments()).toBe(0);
  });

  it("allows 5 an hour from one address and stores only a hash of it", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await send()).status);
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
    const limits = await db.collection("rateLimits").find().toArray();
    expect(JSON.stringify(limits)).not.toContain("10.0.0.");
  });
});

describe("indexes", () => {
  it("expire documents by date and can be created again", async () => {
    await createIndexes(db);
    for (const name of ["quoteRequests", "applications", "files", "rateLimits"]) {
      const indexes = await db.collection(name).indexes();
      expect(indexes).toContainEqual(expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }));
    }
    expect(await requests().indexes()).toContainEqual(
      expect.objectContaining({ key: { submissionId: 1 }, unique: true }),
    );
  });
});
