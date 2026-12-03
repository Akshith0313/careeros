import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://127.0.0.1:4173", trace: "retain-on-failure" },
  webServer: { command: "npm run preview -- --port 4173 --strictPort", url: "http://127.0.0.1:4173", reuseExistingServer: !process.env.CI },
  projects: [
    { name: "desktop", testIgnore: [/a11y/, /mobile/], use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testMatch: /mobile/, use: { ...devices["Pixel 5"] } },
    { name: "accessibility", testMatch: /a11y/, use: { ...devices["Desktop Chrome"] } },
  ],
});
