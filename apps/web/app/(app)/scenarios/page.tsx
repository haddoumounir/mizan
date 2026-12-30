import { PageHeader } from "@workspace/app/components/page-header";
import { canSimulate, OverviewQuery } from "@workspace/contracts";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import type { Metadata } from "next";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { getFilterChoices, getProfitChange, listScenarios, requireCompany } from "@/lib/session";
import { SavedScenarios } from "./saved-scenarios";
import { Simulator } from "./simulator";

export const metadata: Metadata = { title: "Scenarios" };

export default async function ScenariosPage({ searchParams }: PageProps<"/scenarios">) {
  const { can } = await requireCompany();
  const query = OverviewQuery.safeParse(await searchParams).data ?? OverviewQuery.parse({});
  const [sales, choices, scenarios] = await Promise.all([
    getProfitChange({ ...query, by: "subcategory" }),
    getFilterChoices(),
    listScenarios(),
  ]);
  const canWrite = can({ decision: ["write"] }).success;
  return (
    <>
      <PageHeader
        title="Scenarios"
        description="Try a new price, cost or discount, and see what it would do to gross profit."
      />
      {sales ? (
        <>
          <SalesFilters query={query} choices={choices} lastDay={sales.to} />
          {canSimulate(sales) ? (
            <Simulator sales={sales} query={query} canSave={canWrite} />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Nothing was sold here</EmptyTitle>
                <EmptyDescription>Choose a longer period or other filters.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
      {scenarios.length > 0 && <SavedScenarios scenarios={scenarios} canWrite={canWrite} />}
    </>
  );
}
