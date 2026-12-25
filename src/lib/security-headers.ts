// Security headers (SEC-5), used by next.config.ts.

const TURNSTILE = "https://challenges.cloudflare.com";

type Directives = Record<string, string[]>;

const base: Directives = {
  "default-src": ["'self'"],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:", "https://cdn.sanity.io"],
  "font-src": ["'self'"],
  "connect-src": ["'self'"],
  "object-src": ["'none'"],
  "base-uri": ["'self'"],
  "form-action": ["'self'"],
  "frame-ancestors": ["'none'"],
};

function serialise(directives: Directives, isDev: boolean) {
  // The development server needs eval and a websocket, and runs on plain HTTP.
  const all: Directives = isDev
    ? {
        ...directives,
        "script-src": [...directives["script-src"], "'unsafe-eval'"],
        "connect-src": [...directives["connect-src"], "ws:"],
      }
    : { ...directives, "upgrade-insecure-requests": [] };

  return Object.entries(all)
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");
}

/** Used by proxy.ts, with a new nonce for each response. */
export const adminPolicy = (nonce: string, isDev: boolean) =>
  serialise({ ...base, "script-src": ["'self'", `'nonce-${nonce}'`] }, isDev);

const common = (frames: "DENY" | "SAMEORIGIN") => [
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: frames },
];

const noIndex = { key: "X-Robots-Tag", value: "noindex, nofollow" };

function headers(directives: Directives, isDev: boolean, frames: "DENY" | "SAMEORIGIN" = "DENY") {
  return [{ key: "Content-Security-Policy", value: serialise(directives, isDev) }, ...common(frames)];
}

export function securityHeaderRules(isDev: boolean, preview = false) {
  const publicHeaders = (rules: ReturnType<typeof headers>) => (preview ? [...rules, noIndex] : rules);
  return [
    {
      // Public pages. Inline scripts are allowed so that pages can stay static.
      source: "/((?!(?:studio|admin)(?:/|$)).*)",
      headers: publicHeaders(
        headers({ ...base, "script-src": ["'self'", "'unsafe-inline'", TURNSTILE], "frame-src": [TURNSTILE] }, isDev),
      ),
    },
    // The policy for /admin comes from proxy.ts.
    { source: "/admin/:path*", headers: [...common("DENY"), noIndex] },
    {
      source: "/studio/:path*",
      headers: [...headers(
        {
          ...base,
          "script-src": ["'self'", "'unsafe-inline'", "https://core.sanity-cdn.com"],
          "img-src": ["'self'", "data:", "blob:", "https:"],
          "font-src": ["'self'", "data:", "https:"],
          "connect-src": [
            "'self'",
            "https://*.api.sanity.io",
            "wss://*.api.sanity.io",
            "https://*.apicdn.sanity.io",
            "https://*.sanity-cdn.com",
            "https://cdn.sanity.io",
          ],
          "worker-src": ["'self'", "blob:"],
          "frame-src": ["'self'", "https:"],
          "frame-ancestors": ["'self'"],
        },
        isDev,
        "SAMEORIGIN",
      ), noIndex],
    },
  ];
}
