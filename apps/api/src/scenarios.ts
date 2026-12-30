import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { canSimulate, type NewScenario, type Scenario, simulate } from "@workspace/contracts";
import { count, desc, eq } from "drizzle-orm";
import { CompanyData } from "./company-data.js";
import { decision, scenario } from "./company-schema.js";
import { Overviews } from "./overview.js";

/** A stored scenario as the web app receives it. */
export const toScenario = ({
  id,
  name,
  query,
  changes,
  baseline,
  result,
  createdAt,
}: typeof scenario.$inferSelect): Scenario => ({
  id,
  name,
  query,
  changes,
  baseline,
  result,
  createdAt: createdAt.toISOString(),
});

@Injectable()
export class Scenarios {
  constructor(
    private readonly companyData: CompanyData,
    private readonly overviews: Overviews,
  ) {}

  list(organizationId: string): Promise<Scenario[]> {
    return this.companyData.run(organizationId, async (tx) => {
      const rows = await tx.select().from(scenario).orderBy(desc(scenario.createdAt)).limit(20);
      return rows.map(toScenario);
    });
  }

  /** Works everything out again from the sales: the browser only sends what was chosen. */
  async save(organizationId: string, { name, query, changes }: NewScenario) {
    const change = await this.overviews.explain(organizationId, { ...query, by: "subcategory" });
    if (!change || !canSimulate(change)) {
      throw new BadRequestException("There are no sales here to change");
    }
    const { groups, ...baseline } = change;
    const result = simulate(baseline, changes);
    return this.companyData.run(organizationId, async (tx) => {
      const [saved] = await tx
        .insert(scenario)
        .values({ organizationId, name, query, changes, baseline, result })
        .returning();
      if (!saved) throw new Error("The scenario was not saved");
      return toScenario(saved);
    });
  }

  delete(organizationId: string, id: string) {
    return this.companyData.run(organizationId, async (tx) => {
      const [used] = await tx
        .select({ times: count() })
        .from(decision)
        .where(eq(decision.scenarioId, id));
      if (used?.times) throw new ConflictException("A decision is based on this scenario");
      await tx.delete(scenario).where(eq(scenario.id, id));
    });
  }
}
