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

function headers(directives: Directives, isDev: boolean) {
  // The development server needs eval and a websocket, and runs on plain HTTP.
  const all: Directives = isDev
    ? {
        ...directives,
        "script-src": [...directives["script-src"], "'unsafe-eval'"],
        "connect-src": [...directives["connect-src"], "ws:"],
      }
    : { ...directives, "upgrade-insecure-requests": [] };

  const policy = Object.entries(all)
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");

  return [
    { key: "Content-Security-Policy", value: policy },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: directives["frame-ancestors"][0] === "'none'" ? "DENY" : "SAMEORIGIN" },
  ];
}

export function securityHeaderRules(isDev: boolean) {
  return [
    {
      // Public pages. Inline scripts are allowed so that pages can stay static.
      source: "/((?!(?:studio|admin)(?:/|$)).*)",
      headers: headers(
        {
          ...base,
          "script-src": ["'self'", "'unsafe-inline'", TURNSTILE],
          "frame-src": [TURNSTILE],
        },
        isDev,
      ),
    },
    {
      // No inline scripts. Milestone 5 will need a per-request nonce from proxy.ts.
      source: "/admin/:path*",
      headers: headers({ ...base, "script-src": ["'self'"] }, isDev),
    },
    {
      source: "/studio/:path*",
      headers: headers(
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
      ),
    },
  ];
}
