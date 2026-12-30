import { defineConfig, devices } from "@playwright/test";

/** Runs against the full Docker stack, started with `pnpm run up`. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${process.env.MIZAN_WEB_PORT ?? 3100}`,
    screenshot: "only-on-failure",
  },
});
