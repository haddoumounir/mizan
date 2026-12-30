import { PageHeader } from "@workspace/app/components/page-header";
import { OverviewQuery } from "@workspace/contracts";
import type { Metadata } from "next";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { roleNames } from "@/lib/roles";
import { getFilterChoices, getOverview, requireCompany } from "@/lib/session";
import { OverviewCharts } from "./overview-charts";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  const { company, role, can } = await requireCompany();
  const query = OverviewQuery.safeParse(await searchParams).data ?? OverviewQuery.parse({});
  const [overview, choices] = await Promise.all([getOverview(query), getFilterChoices()]);
  return (
    <>
      <PageHeader title={company.name} description={`You are signed in as ${roleNames[role]}.`} />
      {overview ? (
        <>
          <SalesFilters query={query} choices={choices} lastDay={overview.lastDay} />
          <OverviewCharts overview={overview} />
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
