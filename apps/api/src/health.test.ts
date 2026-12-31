import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Health } from "@workspace/contracts";
import { afterEach, expect, test } from "vitest";
import { AppModule } from "./app.module.js";
import { Database } from "./database.js";
import { AUTH } from "./database.module.js";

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

test("a sign-in request that fails gets an answer, and does not stop the API", async () => {
  // Better Auth lets this error out when the database is lost while it counts attempts.
  const handler = () => Promise.reject(new Error("Connection terminated unexpectedly"));
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(AUTH)
    .useValue({ options: {}, handler })
    .compile();
  app = module.createNestApplication({ logger: false, bodyParser: false });
  await app.listen(0, "127.0.0.1");
  const signal = AbortSignal.timeout(2000);
  const response = await fetch(`${await app.getUrl()}/api/auth/ok`, { signal });
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("terminated");
});
