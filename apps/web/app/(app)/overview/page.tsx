import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
import { OverviewQuery, ProfitChangeQuery } from "@workspace/contracts";
import { t, tl } from "@workspace/ui/lib/language";
import { NextStep } from "@/components/next-step";
import { NoSales } from "@/components/no-sales";
import { SalesFilters } from "@/components/sales-filters";
import { roleNames } from "@/lib/roles";
import { toSearch } from "@/lib/sales-query";
import {
  getFilterChoices,
  getOverview,
  getProfitChange,
  listDecisions,
  listMarginLimits,
  listScenarios,
  requireCompany,
} from "@/lib/session";
import { FirstDecision } from "./first-decision";
import { MarginWarning } from "./margin-warning";
import { OverviewCharts } from "./overview-charts";

export const generateMetadata = pageTitle("Overview");

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  await loadLanguage();
  const { company, role, can } = await requireCompany();
  const query = OverviewQuery.safeParse(await searchParams).data ?? OverviewQuery.parse({});
  const [overview, change, choices, scenarios, decisions, limits] = await Promise.all([
    getOverview(query),
    getProfitChange(ProfitChangeQuery.parse(query)),
    getFilterChoices(),
    listScenarios(),
    listDecisions(),
    listMarginLimits(),
  ]);
  const canWrite = can({ decision: ["write"] }).success;
  const isFirst = canWrite && !decisions.some(({ status }) => status === "approved");
  const waiting = decisions.filter(({ status }) => status === "proposed");
  const canAnswer = can({ decision: ["approve"] }).success;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          title={company.name}
          description={
            overview
              ? t("Compared with the same number of days before.")
              : t("You are signed in as {value}.", { value: tl(roleNames[role]) })
          }
        />
        {overview && <SalesFilters query={query} choices={choices} lastDay={overview.lastDay} />}
      </div>
      {overview ? (
        <div className="flex flex-col gap-4">
          <MarginWarning limits={limits} />
          {isFirst && <FirstDecision hasScenario={scenarios.length > 0} decisions={decisions} />}
          {!isFirst && canAnswer && waiting[0] && (
            <NextStep
              title={
                waiting.length === 1
                  ? t("A decision is waiting for your answer")
                  : t("{count} decisions are waiting for your answer", { count: waiting.length })
              }
              description={
                waiting.length === 1 ? waiting[0].title : t("Approve or reject each one.")
              }
              href={waiting.length === 1 ? `/decisions/${waiting[0].id}` : "/decisions"}
              action={waiting.length === 1 ? t("Open the decision") : t("Open decisions")}
            />
          )}
          <OverviewCharts
            overview={overview}
            change={change}
            causesHref={`/profit?${toSearch(query)}`}
            limits={limits}
            categories={choices.categories}
            canSetLimits={canWrite}
          />
        </div>
      ) : (
        <NoSales canImport={can({ data: ["import"] }).success} />
      )}
    </>
  );
}
