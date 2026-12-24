import { defineConfig } from "@playwright/test";

const port = 3100;

// Runs against the production build: run `npm run build` first.
// These values win over .env.local, so browser tests use the Docker database and
// never send real email. Cloudflare's test keys always pass.
const testServices = {
  NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
  MONGODB_URI: "mongodb://127.0.0.1:27018/?replicaSet=rs0&directConnection=true",
  MONGODB_DB: `e2e_${Date.now()}`,
  RESEND_API_KEY: "test-not-a-key",
  EMAIL_FROM: "site@example.com",
  QUOTE_ALERT_TO: "sales@example.com",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
  RATE_LIMIT_SECRET: "e2e-secret",
};
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `node --conditions=react-server scripts/create-indexes.ts && npm run start -- -p ${port}`,
    env: testServices,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
