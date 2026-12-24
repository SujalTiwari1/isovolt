import type { NextConfig } from "next";
import { isDevelopment, publicEnv } from "./src/lib/env";
import { securityHeaderRules } from "./src/lib/security-headers";

// Stops `dev`, `build` and `start` when a required variable is missing (SEC-7).
publicEnv();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => securityHeaderRules(isDevelopment()),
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
