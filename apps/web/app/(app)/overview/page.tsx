import { PageHeader } from "@workspace/app/components/page-header";
import { OverviewQuery, ProfitChangeQuery } from "@workspace/contracts";
import type { Metadata } from "next";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { roleNames } from "@/lib/roles";
import { toSearch } from "@/lib/sales-query";
import {
  getFilterChoices,
  getOverview,
  getProfitChange,
  listDecisions,
  listScenarios,
  requireCompany,
} from "@/lib/session";
import { FirstDecision } from "./first-decision";
import { OverviewCharts } from "./overview-charts";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  const { company, role, can } = await requireCompany();
  const query = OverviewQuery.safeParse(await searchParams).data ?? OverviewQuery.parse({});
  const [overview, change, choices, scenarios, decisions] = await Promise.all([
    getOverview(query),
    getProfitChange(ProfitChangeQuery.parse(query)),
    getFilterChoices(),
    listScenarios(),
    listDecisions(),
  ]);
  const isFirst =
    can({ decision: ["write"] }).success && !decisions.some(({ status }) => status === "approved");
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title={company.name}
          description={
            overview
              ? "Compared with the same number of days before."
              : `You are signed in as ${roleNames[role]}.`
          }
        />
        {overview && <SalesFilters query={query} choices={choices} lastDay={overview.lastDay} />}
      </div>
      {overview ? (
        <div className="flex flex-col gap-4">
          {isFirst && <FirstDecision hasScenario={scenarios.length > 0} decisions={decisions} />}
          <OverviewCharts
            overview={overview}
            change={change}
            causesHref={`/profit?${toSearch(query)}`}
          />
        </div>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
