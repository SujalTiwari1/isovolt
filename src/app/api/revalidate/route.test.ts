import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
// Needs a running Next.js server, so it is replaced. Signature checking is real.
vi.mock("next/cache", () => ({ revalidateTag }));

const secret = "test-secret";
vi.stubEnv("SANITY_WEBHOOK_SECRET", secret);
const { POST } = await import("./route");

/** Signs a body the way Sanity does. */
function request(body: object, signedWith?: string) {
  const payload = JSON.stringify(body);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (signedWith) {
    const time = Date.now();
    const hash = createHmac("sha256", signedWith).update(`${time}.${payload}`).digest("base64url");
    headers["sanity-webhook-signature"] = `t=${time},v1=${hash}`;
  }
  return new NextRequest("http://localhost/api/revalidate", { method: "POST", headers, body: payload });
}

// A signed call waits a few seconds for Sanity to have the change ready.
describe("POST /api/revalidate", { timeout: 15_000 }, () => {
  beforeEach(() => revalidateTag.mockClear());

  it("refuses a call with no signature", async () => {
    const response = await POST(request({ _type: "product" }));
    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("refuses a signature made with another secret", async () => {
    const response = await POST(request({ _type: "product" }, "wrong-secret"));
    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("rejects a signed call with no document type", async () => {
    const response = await POST(request({}, secret));
    expect(response.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("expires the tag for the published type at once", async () => {
    const response = await POST(request({ _type: "product" }, secret));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(revalidateTag).toHaveBeenCalledExactlyOnceWith("product", { expire: 0 });
  });
});
