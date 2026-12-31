"use client";

import { averageDiscount, type Figures, margin, type Overview } from "@workspace/contracts";
import { Grid } from "@workspace/ui/components/charts/grid";
import { Line, LineChart } from "@workspace/ui/components/charts/line-chart";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { XAxis } from "@workspace/ui/components/charts/x-axis";
import { YAxis } from "@workspace/ui/components/charts/y-axis";
import { KPIChange, KPIValue } from "@workspace/ui/components/dashboardblocks/kpi";
import { formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money";
import type { ReactNode } from "react";
import { ChartLegend } from "@/components/chart-legend";
import { QuestionCard } from "@/components/question-card";

const first = "var(--chart-line-primary)";
const second = "var(--chart-line-secondary)";
const muted = "var(--chart-foreground-muted)";
const space = { top: 12, right: 16, bottom: 36, left: 52 };
/** The same day for every reader, whatever their time zone. */
const day = (date: string) => new Date(`${date}T00:00`);

/** The number the whole page is about, so the largest card. */
export function ProfitOverTime({ current, overTime, previous }: Overview) {
  return (
    <QuestionCard
      className="xl:col-span-2"
      title={t("Gross profit")}
      question={t("Do you earn more than before, and when did it change?")}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <KPIValue className="text-5xl" format={formatMoneyCompact} value={current.profit} />
          <KPIChange
            comparison={t("the period before")}
            previous={previous?.profit}
            value={current.profit}
          />
        </div>
        {previous && (
          <ChartLegend
            items={[
              { label: t("This period"), color: first },
              { label: t("The period before"), color: muted },
            ]}
          />
        )}
      </div>
      <LineChart
        accessibility={{
          label: t("Gross profit over time"),
          names: { current: t("Now"), previous: t("Before") },
          formatValue: formatMoney,
          table: "toggle",
        }}
        data={overTime.map((point) => ({
          date: day(point.from),
          current: point.current.profit,
          previous: point.previous.profit,
        }))}
        aspectRatio="auto"
        className="h-72 md:h-chart xl:h-auto xl:min-h-chart xl:flex-1"
        margin={space}
      >
        <Grid horizontal />
        {previous && (
          <Line
            dataKey="previous"
            fadeEdges={false}
            stroke={muted}
            strokeDasharray="4 4"
            strokeWidth={2}
          />
        )}
        <Line dataKey="current" fadeEdges={false} stroke={first} strokeWidth={2} />
        <XAxis />
        <YAxis formatValue={formatMoneyCompact} />
        <ChartTooltip
          // In the order of the lines, which the dots take their colours from.
          rows={(point) => [
            ...(previous
              ? [{ color: muted, label: t("Before"), value: formatMoney(Number(point.previous)) }]
              : []),
            { color: first, label: t("Now"), value: formatMoney(Number(point.current)) },
          ]}
        />
      </LineChart>
    </QuestionCard>
  );
}

const percent = (value: unknown) =>
  typeof value === "number" ? formatPercent(value, { maximumFractionDigits: 1 }) : "–";

export function MarginAndDiscount({
  overTime,
  previous,
  action,
}: Pick<Overview, "overTime" | "previous"> & { action?: ReactNode }) {
  const point = (date: string, figures: Figures) => ({
    date: day(date),
    margin: margin(figures),
    discount: averageDiscount(figures),
  });
  return (
    <QuestionCard
      title={t("Margin and discount")}
      action={action}
      question={
        previous
          ? t("Do discounts eat your margin? This period, after the one before it.")
          : t("Do discounts eat your margin?")
      }
    >
      <ChartLegend
        items={[
          { label: t("Margin"), color: first },
          { label: t("Average discount"), color: second },
        ]}
      />
      <LineChart
        accessibility={{
          label: t("Margin and average discount over time"),
          names: { margin: t("Margin"), discount: t("Average discount") },
          formatValue: percent,
          table: "toggle",
        }}
        data={[
          ...(previous ? overTime.map((both) => point(both.previousFrom, both.previous)) : []),
          ...overTime.map((both) => point(both.from, both.current)),
        ]}
        aspectRatio="auto"
        className="h-52 md:h-chart"
        margin={space}
      >
        <Grid horizontal />
        <Line dataKey="margin" fadeEdges={false} stroke={first} strokeWidth={2} />
        <Line dataKey="discount" fadeEdges={false} stroke={second} strokeWidth={2} />
        <XAxis />
        <YAxis formatValue={(value) => formatPercent(value)} />
        <ChartTooltip
          rows={(both) => [
            { color: first, label: t("Margin"), value: percent(both.margin) },
            { color: second, label: t("Average discount"), value: percent(both.discount) },
          ]}
        />
      </LineChart>
    </QuestionCard>
  );
}
