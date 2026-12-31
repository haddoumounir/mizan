import { randomUUID } from "node:crypto";
import { and, desc, eq, gt, like, lt, notInArray } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import type { Database } from "./database.js";
import { SalesImports } from "./sales-imports.js";
import { member, organization, user } from "./schema.js";

/** Other companies get their id from Better Auth, which never puts a dash in it. */
export const demoId = "demo-";
export const isDemo = like(organization.id, `${demoId}%`);

/** Each demo takes about 7 MB of a small database, so the oldest make room for new ones. */
const mostDemos = 20;
const day = 24 * 60 * 60 * 1000;

/** Gives a visitor without an account a company of their own, full of made-up sales. */
export async function openDemo(database: Database, userId: string) {
  const { db } = database;
  await removeOldDemos(database);
  const id = `${demoId}${randomUUID()}`;
  const createdAt = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(organization).values({ id, name: "Demo Shop", slug: id, createdAt });
    await tx
      .insert(member)
      .values({ id: randomUUID(), organizationId: id, userId, role: "demo", createdAt });
  });
  await new SalesImports(new CompanyData(database)).addDemo(id);
}

/** Runs before each new demo, so it needs no timer. */
async function removeOldDemos({ db }: Database) {
  const yesterday = new Date(Date.now() - day);
  const kept = db
    .select({ id: organization.id })
    .from(organization)
    .where(and(isDemo, gt(organization.createdAt, yesterday)))
    .orderBy(desc(organization.createdAt))
    .limit(mostDemos - 1);
  await db.delete(organization).where(and(isDemo, notInArray(organization.id, kept)));
  await db.delete(user).where(and(eq(user.isAnonymous, true), lt(user.createdAt, yesterday)));
}
