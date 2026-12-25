import type { NextConfig } from "next";
import { adminEnv, isDevelopment, isPreview, publicEnv, quoteEnv, serverEnv } from "./src/lib/env";
import { securityHeaderRules } from "./src/lib/security-headers";

// Stops `dev`, `build` and `start` when a required variable is missing (SEC-7).
publicEnv();
serverEnv();
quoteEnv();
adminEnv();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => securityHeaderRules(isDevelopment(), isPreview()),
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
