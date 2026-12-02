import { defineConfig, devices } from "@playwright/test";

const candidate = process.env.QA_TEST_CANDIDATE === "true";

export default defineConfig({
  webServer: candidate ? {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    timeout: 120_000,
  } : undefined,
  testDir: "./qa",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: process.env.QA_CHROMIUM_PATH },
      },
    },
    { name: "tablet-webkit", use: { ...devices["iPad (gen 7)"] } },
  ],
});
