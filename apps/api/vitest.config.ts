import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: "./src/testing/database.ts",
    env: {
      // The compose server, in a database of its own.
      DATABASE_URL: "postgres://mizan:mizan@127.0.0.1:5433/mizan_test",
      WEB_URL: "http://localhost:3100",
      BETTER_AUTH_SECRET: "only-used-by-the-automated-tests",
      PROXY_SECRET: "only-used-by-the-automated-tests",
    },
  },
});
