import { defineConfig } from "@playwright/test";

// `npm run build` first. A throwaway database and a stand-in AI: these tests can't reach the live ones.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  use: { baseURL: "http://localhost:3005", locale: "en-GB", trace: "on-first-retry" },
  webServer: { command: "npm run start:local", env: { PORT: "3005" }, url: "http://localhost:3005/api/health", timeout: 180_000, reuseExistingServer: !process.env.CI },
});
