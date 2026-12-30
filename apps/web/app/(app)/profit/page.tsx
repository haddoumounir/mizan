import { PageHeader } from "@workspace/app/components/page-header";
import { ProfitChangeQuery } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty";
import type { Metadata } from "next";
import Link from "next/link";
import { NextStep } from "@/components/next-step";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { toSearch } from "@/lib/sales-query";
import { getFilterChoices, getOverview, getProfitChange, requireCompany } from "@/lib/session";
import { ProfitReport } from "./profit-report";

export const metadata: Metadata = { title: "Profit change" };

export default async function ProfitPage({ searchParams }: PageProps<"/profit">) {
  const { can } = await requireCompany();
  const query = ProfitChangeQuery.safeParse(await searchParams).data ?? ProfitChangeQuery.parse({});
  const { by, ...filters } = query;
  const [change, overview, choices] = await Promise.all([
    getProfitChange(query),
    getOverview(filters),
    getFilterChoices(),
  ]);
  const comparable = change && (change.previous.units !== 0 || change.previous.revenue !== 0);
  return (
    <>
      <PageHeader
        title="Profit change"
        description="Why gross profit went up or down, compared with the same number of days before."
      />
      {change ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SalesFilters query={query} choices={choices} lastDay={change.to} />
            <Link
              href={`/scenarios?${toSearch(filters)}`}
              className={buttonVariants({ size: "sm" })}
            >
              Test a change
            </Link>
          </div>
          {comparable ? (
            <>
              <ProfitReport change={change} overTime={overview?.overTime ?? []} query={query} />
              <NextStep
                title="Found the cause?"
                description="Try a new price, cost or discount on these sales, before you change anything."
                href={`/scenarios?${toSearch(filters)}`}
                action="Try it out"
              />
            </>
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
