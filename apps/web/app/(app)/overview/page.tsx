import { PageHeader } from "@workspace/app/components/page-header";
import { OverviewQuery } from "@workspace/contracts";
import type { Metadata } from "next";
import { NextStep } from "@/components/next-step";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { roleNames } from "@/lib/roles";
import { toSearch } from "@/lib/sales-query";
import {
  getFilterChoices,
  getOverview,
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
  const [overview, choices, scenarios, decisions] = await Promise.all([
    getOverview(query),
    getFilterChoices(),
    listScenarios(),
    listDecisions(),
  ]);
  const isFirst =
    can({ decision: ["write"] }).success && !decisions.some(({ status }) => status === "approved");
  return (
    <>
      <PageHeader
        title={company.name}
        description={
          overview
            ? "Your sales and gross profit, compared with the same number of days before."
            : `You are signed in as ${roleNames[role]}.`
        }
      />
      {overview ? (
        <>
          {isFirst && <FirstDecision hasScenario={scenarios.length > 0} decisions={decisions} />}
          <SalesFilters query={query} choices={choices} lastDay={overview.lastDay} />
          <OverviewCharts overview={overview} />
          <NextStep
            title="Why did profit change?"
            description="See how much came from prices, costs, volume and mix."
            href={`/profit?${toSearch(query)}`}
            action="See the causes"
          />
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
