const { defineConfig, devices } = require("playwright/test");
const integration = process.env.E2E_MODE === "integration";
const dev = process.env.E2E_MODE === "dev";
const ci = process.env.CI === "true";
if (!process.env.E2E_RUN) throw Error("Run npm run test:e2e");
module.exports = defineConfig({
  workers: 1,
  retries: ci && dev ? 1 : 0,
  timeout: integration ? 600000 : ci ? 300000 : 180000,
  expect: { timeout: 15000 },
  outputDir: "../test-results/e2e",
  reporter: [["list"], ["html", { open: "never", outputFolder: "../playwright-report" }]],
  use: {
    baseURL: process.env.FRONTEND_ORIGIN,
    actionTimeout: ci ? 45000 : 15000,
    navigationTimeout: 90000,
    trace: integration || dev ? "off" : "retain-on-failure",
    video: integration || ci ? "off" : "retain-on-failure",
    screenshot: integration ? "off" : "only-on-failure",
    serviceWorkers: "block",
  },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1920, height: 1080 } } },
    {
      name: "iphone",
      use: {
        ...devices["iPhone 13"],
        browserName: "webkit",
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "android",
      use: {
        ...devices["Pixel 7"],
        browserName: "chromium",
        viewport: { width: 412, height: 915 },
        // Keep the mobile viewport and touch input without expensive high-DPI WebGL on CI.
        ...(ci ? { deviceScaleFactor: 1 } : {}),
      },
    },
    ...(integration
      ? []
      : [
          {
            name: "mixed",
            use: { browserName: "chromium", viewport: { width: 1920, height: 1080 } },
          },
        ]),
  ],
  webServer: [
    {
      command: "node ../e2e/web-server.cjs dist/main.js",
      cwd: "../backend",
      env: { PORT: "3101" },
      url: process.env.BACKEND_API_URL + "/api/health",
      timeout: 60000,
    },
    {
      command: `node ../e2e/web-server.cjs ../node_modules/next/dist/bin/next dev -p ${new URL(process.env.FRONTEND_ORIGIN).port} -H localhost`,
      cwd: "../frontend",
      url: process.env.FRONTEND_ORIGIN + "/health",
      timeout: 120000,
    },
  ],
});
