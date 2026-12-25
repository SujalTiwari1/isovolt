// The daily database check (PRD 4.4). Needs the Docker test database.
import { describe, expect, it, vi } from "vitest";

for (const [name, value] of Object.entries({
  MONGODB_URI: "mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true",
  MONGODB_DB: "keep_alive_test",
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

const { GET } = await import("../../src/app/api/cron/keep-alive/route");
const call = (authorization?: string) =>
  GET(new Request("http://site.test/api/cron/keep-alive", { headers: authorization ? { authorization } : {} }));

describe("GET /api/cron/keep-alive", () => {
  it("pings the database when the secret matches", async () => {
    vi.stubEnv("CRON_SECRET", "a-long-cron-secret");
    const response = await call("Bearer a-long-cron-secret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("refuses a missing or wrong secret, and everything when none is set", async () => {
    vi.stubEnv("CRON_SECRET", "a-long-cron-secret");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });
});
