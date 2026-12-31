import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "./src/testing/database.ts",
    // Some tests load two years of sales, and a CI machine can be three times slower than a laptop.
    testTimeout: 20_000,
    env: {
      // The compose server, in a database of its own.
      DATABASE_URL: "postgres://mizan:mizan@127.0.0.1:5433/mizan_test",
      WEB_URL: "http://localhost:3100",
      ADMIN_URL: "http://localhost:3200",
      BETTER_AUTH_SECRET: "only-used-by-the-automated-tests",
      PROXY_SECRET: "only-used-by-the-automated-tests",
    },
  },
});
