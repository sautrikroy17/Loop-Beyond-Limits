import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://127.0.0.1:4175",
    ...(process.env.CHROME_EXECUTABLE ? { launchOptions: { executablePath: process.env.CHROME_EXECUTABLE } } : {}),
  },
  webServer: {
    command: "npm run preview -- --port 4175",
    url: "http://127.0.0.1:4175/login",
    timeout: 120000,
    reuseExistingServer: !process.env.CI,
  },
});
