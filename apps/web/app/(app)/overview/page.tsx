import { PageHeader } from "@workspace/app/components/page-header";
import { OverviewRange } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty";
import type { Metadata } from "next";
import Link from "next/link";
import { roleNames } from "@/lib/roles";
import { getOverview, requireCompany } from "@/lib/session";
import { DemoButton } from "./demo-button";
import { OverviewCharts } from "./overview-charts";
import { RangePicker } from "./range-picker";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  const { company, role, can } = await requireCompany();
  const range = OverviewRange.catch("12m").parse((await searchParams).range);
  const overview = await getOverview(range);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={company.name} description={`You are signed in as ${roleNames[role]}.`} />
        {overview && <RangePicker range={range} lastDay={overview.lastDay} />}
      </div>
      {overview ? (
        <OverviewCharts overview={overview} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No sales data yet</EmptyTitle>
            <EmptyDescription>
              {can({ data: ["import"] }).success
                ? "Import a sales file, or look around with two years of made-up sales first."
                : "An admin or analyst will import your company's sales here."}
            </EmptyDescription>
          </EmptyHeader>
          {can({ data: ["import"] }).success && (
            <EmptyContent>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/data" className={buttonVariants()}>
                  Import sales
                </Link>
                <DemoButton />
              </div>
            </EmptyContent>
          )}
        </Empty>
      )}
    </>
  );
}
