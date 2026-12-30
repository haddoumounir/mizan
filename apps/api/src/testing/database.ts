import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const server = "postgres://mizan:mizan@127.0.0.1:5433";

/** Starts every test run from an empty database built by the real migrations. */
export default async function setup() {
  const admin = drizzle(`${server}/mizan`);
  await admin.execute("drop database if exists mizan_test with (force)");
  await admin.execute("create database mizan_test");
  await admin.$client.end();

  const db = drizzle(`${server}/mizan_test`);
  await migrate(db, { migrationsFolder: "drizzle" });
  await db.$client.end();
}
