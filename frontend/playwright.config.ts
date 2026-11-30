import { defineConfig,devices } from "@playwright/test";
const python=process.env.TERMWISE_TEST_PYTHON||"python";
const port=Number(process.env.TERMWISE_TEST_PORT||8011);
if(/["\r\n]/.test(python)||!Number.isInteger(port)||port<1024||port>65535) {
  throw new Error("Check TERMWISE_TEST_PYTHON and TERMWISE_TEST_PORT.");
}
const origin=`http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  webServer: {
    command: `"${python}" -m uvicorn backend.app.main:app --host 127.0.0.1 --port ${port}`,
    cwd: "..",
    url: `${origin}/api/health`,
    reuseExistingServer: false,
  },
  use: {
    baseURL: origin,
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? {
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
        args: JSON.parse(process.env.PLAYWRIGHT_CHROMIUM_ARGS||"[]"),
      }
      :{},
  },
  projects: [
    { name: "desktop",use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"],defaultBrowserType: "chromium" },
    },
  ],
});
