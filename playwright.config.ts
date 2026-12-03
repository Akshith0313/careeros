import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 2,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    channel: process.env.NEXTWARD_EDGE === "1" ? "msedge" : undefined,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "desktop",
      testIgnore: [/a11y/, /mobile/, /live/],
      use: { ...devices["Desktop Chrome"] },
    },
    { name: "mobile", testMatch: /mobile/, use: { ...devices["Pixel 5"] } },
    { name: "live", testMatch: /live/, use: { ...devices["Desktop Chrome"] } },
    {
      name: "accessibility",
      testMatch: /a11y/,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
