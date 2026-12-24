import { defineConfig } from "@playwright/test";

const port = 3100;

// Runs against the production build: run `npm run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npm run start -- -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
