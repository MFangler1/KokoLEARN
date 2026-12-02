import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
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
