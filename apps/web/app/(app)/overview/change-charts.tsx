"use client";

import type { Overview, ProfitChange, ProfitParts } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import { Bar } from "@workspace/ui/components/charts/bar";
import { BarChart } from "@workspace/ui/components/charts/bar-chart";
import { BarXAxis } from "@workspace/ui/components/charts/bar-x-axis";
import { BarYAxis } from "@workspace/ui/components/charts/bar-y-axis";
import { Grid } from "@workspace/ui/components/charts/grid";
import { ChartTooltip } from "@workspace/ui/components/charts/tooltip";
import { waterfallData } from "@workspace/ui/components/charts/waterfall";
import { formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoney, formatMoneyCompact } from "@workspace/ui/lib/money";
import Link from "next/link";
import { NothingBefore, QuestionCard } from "@/components/question-card";
import { causes } from "@/lib/causes";
import { withOwnNames } from "./own-names";

const colors = {
  increase: "var(--chart-positive)",
  decrease: "var(--chart-negative)",
  total: "var(--chart-foreground-muted)",
};

export function CausesChart({
  current,
  previous,
  parts,
}: Pick<ProfitChange, "current" | "previous" | "parts">) {
  const causesOf = Object.entries(parts) as [keyof ProfitParts, number][];
  return (
    <BarChart
      accessibility={{
        label: t("What changed profit"),
        formatValue: formatMoney,
        table: "toggle",
      }}
      data={waterfallData(
        [
          { label: t("Before"), value: previous.profit, total: true },
          ...causesOf
            .filter(([, value]) => Math.round(value) !== 0)
            .map(([part, value]) => ({ label: tl(causes[part].label), value, total: false })),
          { label: t("Now"), value: current.profit, total: true },
        ],
        { colors },
      )}
      aspectRatio="auto"
      barGap={0.45}
      className="h-80 md:h-chart"
      margin={{ top: 8, right: 16, bottom: 28, left: 76 }}
      orientation="horizontal"
      xDataKey="label"
    >
      <Grid horizontal={false} vertical />
      <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap={4} />
      <BarYAxis />
      <BarXAxis numTicks={3} formatValue={formatMoneyCompact} />
      <ChartTooltip
        dotColor={(row) => String(row.waterfallColor)}
        rows={(row) => [
          row.waterfallKind === "total"
            ? {
                color: colors.total,
                label: t("Gross profit"),
                value: formatMoney(Number(row.waterfallEnd)),
              }
            : {
                color: String(row.waterfallColor),
                label: t("Change"),
                value: formatSigned(Number(row.value), formatMoney),
              },
        ]}
      />
    </BarChart>
  );
}

export function ProfitCauses({
  change,
  previous,
  href,
}: Pick<Overview, "previous"> & { change: ProfitChange | null; href: string }) {
  return (
    <QuestionCard
      title={t("What changed profit")}
      question={t("Is it prices, costs or volume?")}
      action={
        <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {t("See the causes")}
        </Link>
      }
    >
      {change && previous ? <CausesChart {...change} /> : <NothingBefore />}
    </QuestionCard>
  );
}

export const MoversChart = ({ movers }: Pick<Overview, "movers">) => (
  <BarChart
    accessibility={{
      label: t("Change in gross profit by product"),
      names: { change: t("Change") },
      formatValue: (value) => formatSigned(value, formatMoney),
      rowLabel: t("Product"),
      table: "toggle",
    }}
    data={withOwnNames(movers).map(({ name, current, previous }) => ({
      name,
      current,
      previous,
      change: current - previous,
      color: current < previous ? colors.decrease : colors.increase,
    }))}
    aspectRatio="auto"
    className="h-80 md:h-chart"
    barGap={0.45}
    margin={{ top: 8, right: 16, bottom: 28, left: 124 }}
    orientation="horizontal"
    xDataKey="name"
  >
    <Grid horizontal={false} vertical />
    <Bar colorKey="color" dataKey="change" lineCap={4} />
    <BarYAxis />
    <BarXAxis numTicks={3} formatValue={(value) => formatSigned(value, formatMoneyCompact)} />
    <ChartTooltip
      rows={(row) => [
        { color: colors.total, label: t("Before"), value: formatMoney(Number(row.previous)) },
        { color: colors.total, label: t("Now"), value: formatMoney(Number(row.current)) },
        {
          color: String(row.color),
          label: t("Change"),
          value: formatSigned(Number(row.change), formatMoney),
        },
      ]}
    />
  </BarChart>
);

export function ProductMovers({ movers, previous }: Overview) {
  return (
    <QuestionCard
      title={t("Products that moved profit")}
      question={t("Which ones should you look at first?")}
    >
      {previous && movers.length > 0 ? <MoversChart movers={movers} /> : <NothingBefore />}
    </QuestionCard>
  );
}
