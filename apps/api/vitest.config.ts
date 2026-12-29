import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The compose database.
    env: { DATABASE_URL: "postgres://mizan:mizan@127.0.0.1:5433/mizan" },
  },
});
