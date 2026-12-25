import { describe, expect, it } from "vitest";
import { adminPolicy, securityHeaderRules } from "./security-headers";

const [publicRule, adminRule, studioRule] = securityHeaderRules(false);

function header(rule: typeof publicRule, key: string) {
  return rule.headers.find((item) => item.key === key)?.value ?? "";
}

function directive(rule: typeof publicRule, name: string) {
  return (
    header(rule, "Content-Security-Policy")
      .split("; ")
      .find((part) => part.startsWith(`${name} `)) ?? ""
  );
}

describe("securityHeaderRules", () => {
  it("allows inline scripts and the spam check on public pages, without eval", () => {
    expect(directive(publicRule, "script-src")).toBe(
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    );
    expect(directive(publicRule, "frame-src")).toBe("frame-src https://challenges.cloudflare.com");
  });

  it("leaves the admin policy to proxy.ts, which adds a new nonce to each response", () => {
    expect(adminRule.source).toBe("/admin/:path*");
    expect(header(adminRule, "Content-Security-Policy")).toBe("");
    const policy = adminPolicy("abc", false);
    expect(policy).toContain("script-src 'self' 'nonce-abc'");
    expect(policy).not.toContain("script-src 'self' 'nonce-abc' 'unsafe-inline'");
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it("asks search engines not to index admin or Studio", () => {
    expect(header(adminRule, "X-Robots-Tag")).toBe("noindex, nofollow");
    expect(header(studioRule, "X-Robots-Tag")).toBe("noindex, nofollow");
    expect(header(publicRule, "X-Robots-Tag")).toBe("");
  });

  it("gives Studio its own policy", () => {
    expect(studioRule.source).toBe("/studio/:path*");
    expect(directive(studioRule, "connect-src")).toContain("https://*.api.sanity.io");
  });

  it("sets HSTS, referrer policy and frame protection everywhere", () => {
    for (const rule of [publicRule, adminRule, studioRule]) {
      expect(header(rule, "Strict-Transport-Security")).toContain("max-age=");
      expect(header(rule, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(header(rule, "X-Frame-Options")).toMatch(/DENY|SAMEORIGIN/);
    }
  });
});

describe("preview deployments", () => {
  it("are not indexed (SEO-4)", () => {
    const robots = (preview: boolean) =>
      securityHeaderRules(false, preview)[0].headers.find((header) => header.key === "X-Robots-Tag")?.value;
    expect(robots(true)).toContain("noindex");
    expect(robots(false)).toBeUndefined();
  });
});
