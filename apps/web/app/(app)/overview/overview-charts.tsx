"use client";

import type { FilterChoices, MarginCheck, Overview, ProfitChange } from "@workspace/contracts";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { t } from "@workspace/ui/lib/language";
import dynamic from "next/dynamic";
import { QuestionCard } from "@/components/question-card";
import { ProductMovers, ProfitCauses } from "./change-charts";
import { KpiList } from "./kpi-list";
import { MarginLimits } from "./margin-limits";
import { ProductMap } from "./product-map";
import { MarginAndDiscount, ProfitOverTime } from "./trend-charts";

/** Loaded apart, because the shapes of all countries are large. */
const CountryMap = dynamic(() => import("./country-map"), {
  loading: () => <Skeleton className="aspect-3/2 w-full md:aspect-2/1" />,
});

/** The profit first and largest. Then why it changed, with where it happened at the side. */
export function OverviewCharts({
  overview,
  change,
  causesHref,
  limits,
  categories,
  canSetLimits,
}: {
  overview: Overview;
  change: ProfitChange | null;
  causesHref: string;
  limits: MarginCheck[];
  categories: FilterChoices["categories"];
  canSetLimits: boolean;
}) {
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-3">
        <ProfitOverTime {...overview} />
        <KpiList {...overview} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
          <div className="grid gap-4 md:grid-cols-2">
            <ProfitCauses change={change} previous={overview.previous} href={causesHref} />
            <ProductMovers {...overview} />
          </div>
          <ProductMap {...overview} />
        </div>
        <div className="grid min-w-0 content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <QuestionCard title={t("Profit by country")} question={t("Where did it happen?")}>
            <CountryMap countries={overview.countries} previous={overview.previous} />
          </QuestionCard>
          <MarginAndDiscount
            {...overview}
            action={canSetLimits && <MarginLimits limits={limits} categories={categories} />}
          />
        </div>
      </div>
    </>
  );
}
