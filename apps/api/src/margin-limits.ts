import { Injectable } from "@nestjs/common";
import { type MarginCheck, type MarginLimit, MetricQuery } from "@workspace/contracts";
import { asc, eq } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { marginLimit } from "./company-schema.js";
import { Queries } from "./queries.js";

const days = 30;
/** Stored in place of a category, as part of a key cannot be empty. */
const allSales = "";

/** Watches the margin of the last 30 days, in total and for each category somebody chose. */
@Injectable()
export class MarginLimits {
  constructor(
    private readonly companyData: CompanyData,
    private readonly queries: Queries,
  ) {}

  async list(organizationId: string): Promise<MarginCheck[]> {
    const limits = await this.companyData.run(organizationId, (tx) =>
      tx.select().from(marginLimit).orderBy(asc(marginLimit.category)),
    );
    const last = limits.length ? (await this.queries.days(organizationId))?.last : undefined;
    const from = last && new Date(Date.parse(last) - (days - 1) * 86_400_000);
    return Promise.all(
      limits.map(async ({ category, lowest }) => {
        const limit = { category: category || null, lowest };
        if (!from) return { ...limit, margin: null };
        const query = MetricQuery.parse({
          metric: "margin",
          from: from.toISOString().slice(0, 10),
          to: last,
          category: limit.category ?? undefined,
        });
        const { total } = await this.queries.run(organizationId, query);
        return { ...limit, margin: total.value };
      }),
    );
  }

  /** A second limit for the same category replaces the first. */
  set(organizationId: string, { category, lowest }: MarginLimit) {
    return this.companyData.run(organizationId, async (tx) => {
      await tx
        .insert(marginLimit)
        .values({ organizationId, category: category ?? allSales, lowest })
        .onConflictDoUpdate({
          target: [marginLimit.organizationId, marginLimit.category],
          set: { lowest },
        });
    });
  }

  remove(organizationId: string, category: string | null) {
    return this.companyData.run(organizationId, async (tx) => {
      await tx.delete(marginLimit).where(eq(marginLimit.category, category ?? allSales));
    });
  }
}
