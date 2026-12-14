import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e", workers: 1, use: { baseURL: "http://127.0.0.1:3100" }, timeout: 60000,
  webServer: { command: "docker compose up", url: "http://127.0.0.1:3100/health", reuseExistingServer: true, timeout: 120000 }
});
