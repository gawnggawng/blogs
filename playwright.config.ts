import { defineConfig, devices } from "@playwright/test";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error(
    "ADMIN_PASSWORD must be set for Playwright (see .env.example).",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Shared DB + shared client IP (`unknown`) make comment/login rate limits race across workers.
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // Drop .next so unstable_cache cannot keep post IDs from a prior db:seed.
    command: "rm -rf .next && bun run build && bun run start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      ...process.env,
      ENABLE_CRASH_ROUTE: "1",
      SESSION_SECRET:
        process.env.SESSION_SECRET ?? "e2e-session-secret-min-32-characters",
      ADMIN_PASSWORD: adminPassword,
    },
  },
});
