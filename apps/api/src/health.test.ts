import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Health } from "@workspace/contracts";
import { afterEach, expect, test } from "vitest";
import { AppModule } from "./app.module.js";
import { Database } from "./database.js";

let app: INestApplication;
afterEach(() => app.close());

async function getHealth(databaseUrl?: string) {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (databaseUrl) builder.overrideProvider(Database).useValue(new Database(databaseUrl));
  app = (await builder.compile()).createNestApplication({ logger: false });
  await app.listen(0, "127.0.0.1");
  const response = await fetch(`${await app.getUrl()}/health`);
  return { status: response.status, body: Health.parse(await response.json()) };
}

test("reports a reachable database", async () => {
  expect(await getHealth()).toEqual({ status: 200, body: { database: "up" } });
});

test("returns 503 when the database is unreachable", async () => {
  // Nothing listens on port 1.
  expect(await getHealth("postgres://x:x@127.0.0.1:1/x")).toEqual({
    status: 503,
    body: { database: "down" },
  });
});
