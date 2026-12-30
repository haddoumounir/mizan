import { PageHeader } from "@workspace/app/components/page-header";
import { ProfitChangeQuery } from "@workspace/contracts";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import type { Metadata } from "next";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { getFilterChoices, getProfitChange, requireCompany } from "@/lib/session";
import { ProfitReport } from "./profit-report";

export const metadata: Metadata = { title: "Profit change" };

export default async function ProfitPage({ searchParams }: PageProps<"/profit">) {
  const { can } = await requireCompany();
  const query = ProfitChangeQuery.safeParse(await searchParams).data ?? ProfitChangeQuery.parse({});
  const [change, choices] = await Promise.all([getProfitChange(query), getFilterChoices()]);
  const comparable = change && (change.previous.units !== 0 || change.previous.revenue !== 0);
  return (
    <>
      <PageHeader
        title="Profit change"
        description="Why gross profit went up or down, compared with the same number of days before."
      />
      {change ? (
        <>
          <SalesFilters query={query} choices={choices} lastDay={change.to} />
          {comparable ? (
            <ProfitReport change={change} query={query} />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Nothing to compare with</EmptyTitle>
                <EmptyDescription>
                  There are no sales in the days before this period. Choose a shorter period or
                  other filters.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
