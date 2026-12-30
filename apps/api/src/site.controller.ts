import { Controller, Get, Query } from "@nestjs/common";
import { Roles } from "@thallesp/nestjs-better-auth";
import { type SiteCompanies, type SiteOverview, sitePageSize } from "@workspace/contracts";
import { and, count, desc, eq, ilike, not, type SQL, sql } from "drizzle-orm";
import { Database, type Transaction } from "./database.js";
import { isDemo } from "./demo.js";
import { member, organization, user } from "./schema.js";

const realAccount = sql`${user.isAnonymous} is not true`;
const realCompany = not(isDemo);

type Change = SiteOverview["accounts"];

/**
 * For site admins: how Mizan itself is used, without the demos. Companies' own data is out of reach
 * here.
 */
@Roles(["admin"])
@Controller("api/site")
export class SiteController {
  constructor(private readonly database: Database) {}

  @Get("overview")
  async overview(): Promise<SiteOverview> {
    // One snapshot, so that the numbers agree while people sign up.
    return this.database.db.transaction(
      async (tx) => {
        const accounts = await counts(tx, sql`${user} where ${realAccount}`);
        const companies = await counts(tx, sql`${organization} where ${realCompany}`);
        const { rows } = await tx.execute<SiteOverview["newAccountsPerDay"][number]>(sql`
          select day::date::text as "from",
            count(*) filter (where ${user.createdAt}::date = day::date)::int as current,
            count(*) filter (where ${user.createdAt}::date = day::date - 30)::int as previous
          from generate_series(current_date - 29, current_date, interval '1 day') day
          left join ${user}
            on ${user.createdAt}::date in (day::date, day::date - 30) and ${realAccount}
          group by day order by day`);
        return {
          accounts: accounts.total,
          companies: companies.total,
          newAccounts: accounts.added,
          newCompanies: companies.added,
          newAccountsPerDay: rows,
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  @Get("companies")
  async companies(@Query("search") search = "", @Query("page") page = "1"): Promise<SiteCompanies> {
    const { db } = this.database;
    // Percent signs and underscores mean something to Postgres, but not to the person typing.
    const name = `%${String(search).replace(/[\\%_]/g, "\\$&")}%`;
    const matches = and(realCompany, ilike(organization.name, name));
    const wanted = Math.min(Math.max(Number.parseInt(page, 10) || 1, 1), 1_000_000);
    const [total, companies] = await Promise.all([
      db.$count(organization, matches),
      db
        .select({
          id: organization.id,
          name: organization.name,
          createdAt: sql<string>`${organization.createdAt}::date::text`,
          members: count(member.id),
        })
        .from(organization)
        .leftJoin(member, eq(member.organizationId, organization.id))
        .where(matches)
        .groupBy(organization.id)
        .orderBy(desc(organization.createdAt), organization.id)
        .limit(sitePageSize)
        .offset((wanted - 1) * sitePageSize),
    ]);
    return { total, companies };
  }
}

async function counts(tx: Transaction, from: SQL) {
  const { rows } = await tx.execute<Record<"now" | "before" | "earlier", number>>(sql`
    select count(*)::int as now,
      count(*) filter (where created_at::date <= current_date - 30)::int as before,
      count(*) filter (where created_at::date <= current_date - 60)::int as earlier
    from ${from}`);
  const { now = 0, before = 0, earlier = 0 } = rows[0] ?? {};
  const total: Change = { current: now, previous: before };
  const added: Change = { current: now - before, previous: before - earlier };
  return { total, added };
}
