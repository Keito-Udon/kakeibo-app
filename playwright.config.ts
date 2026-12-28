import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  // 開発サーバーは初回の表示が遅く、何人も登録するテストは30秒を超えることがある
  timeout: 60_000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: {
    // CI（028）では、ビルドしたサーバーを新しく起動する
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    // E2Eは短時間に多くのアカウントを作るので、登録の回数制限を緩める（006 FR-022）
    env: { SIGNUP_LIMIT_PER_HOUR: "1000" },
    timeout: 60_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
