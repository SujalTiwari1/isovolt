import { describe, expect, it } from "vitest";
import { securityHeaderRules } from "./security-headers";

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

  it("does not allow inline scripts under /admin", () => {
    expect(adminRule.source).toBe("/admin/:path*");
    expect(directive(adminRule, "script-src")).toBe("script-src 'self'");
  });

  it("gives Studio its own policy", () => {
    expect(studioRule.source).toBe("/studio/:path*");
    expect(directive(studioRule, "connect-src")).toContain("https://*.api.sanity.io");
  });

  it("sets HSTS, referrer policy and frame protection everywhere", () => {
    for (const rule of [publicRule, adminRule, studioRule]) {
      expect(header(rule, "Strict-Transport-Security")).toContain("max-age=");
      expect(header(rule, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      expect(header(rule, "Content-Security-Policy")).toContain("frame-ancestors ");
    }
  });
});
